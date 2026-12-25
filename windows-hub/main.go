// UltraNautic Hub for Windows: the hub in its own window, drawn by Microsoft's Edge engine (WebView2, already on
// Windows 10 and 11). Every hub update reaches the app by itself; only changes to this file need a new .exe, and the
// app updates itself from desktop/version.txt on the hub's site (no question, it restarts as the new version).
//
// The first time it runs (from Downloads) it installs itself: copies itself to %LOCALAPPDATA%\UltraNauticHub, makes a
// Desktop and a Start menu icon, adds itself to Settings > Apps (to uninstall), and registers ultranautic-hub:// links
// so "Bring my stuff" in the PC's browser can hand everything to the app.
//
// The page sees window.NauticApp (like the Android app), so hub/app.js does the same things here: brings stuff over,
// saves downloads to Downloads\UltraNautic, skips the web notification prompt.
//
// Build (on any computer): see build.sh.
package main

import (
	"encoding/base64"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"syscall"
	"time"
	"unsafe"

	webview2 "github.com/jchv/go-webview2"
	"golang.org/x/sys/windows"
	"golang.org/x/sys/windows/registry"
)

const (
	VERSION = 1 // raise on every release, and write the same number to ../desktop/version.txt (build.sh does)
	SITE    = "https://ultranautic.asadalsyed29.workers.dev/"
	NAME    = "UltraNautic Hub"
)

var (
	user32           = windows.NewLazySystemDLL("user32.dll")
	kernel32         = windows.NewLazySystemDLL("kernel32.dll")
	shell32          = windows.NewLazySystemDLL("shell32.dll")
	pMessageBox      = user32.NewProc("MessageBoxW")
	pShowWindow      = user32.NewProc("ShowWindow")
	pGetWindowLong   = user32.NewProc("GetWindowLongPtrW")
	pSetWindowLong   = user32.NewProc("SetWindowLongPtrW")
	pSetWindowPos    = user32.NewProc("SetWindowPos")
	pMonitorFromWin  = user32.NewProc("MonitorFromWindow")
	pGetMonitorInfo  = user32.NewProc("GetMonitorInfoW")
	pGetWindowRect   = user32.NewProc("GetWindowRect")
	pSetExecState    = kernel32.NewProc("SetThreadExecutionState")
	pShellExecute    = shell32.NewProc("ShellExecuteW")
	installDir       = filepath.Join(os.Getenv("LOCALAPPDATA"), "UltraNauticHub")
	installedExe     = filepath.Join(installDir, "UltraNauticHub.exe")
	w                webview2.WebView
	full             bool
	savedStyle       uintptr
	savedRect        [4]int32
	dlFile           *os.File
	dlName           string
)

func msg(text string, flags uintptr) int {
	t, _ := windows.UTF16PtrFromString(text)
	c, _ := windows.UTF16PtrFromString(NAME)
	r, _, _ := pMessageBox.Call(0, uintptr(unsafe.Pointer(t)), uintptr(unsafe.Pointer(c)), flags)
	return int(r)
}

func open(u string) {
	op, _ := windows.UTF16PtrFromString("open")
	f, _ := windows.UTF16PtrFromString(u)
	pShellExecute.Call(0, uintptr(unsafe.Pointer(op)), uintptr(unsafe.Pointer(f)), 0, 0, 1)
}

func same(a, b string) bool { return strings.EqualFold(filepath.Clean(a), filepath.Clean(b)) }

func powershell(script string) {
	c := exec.Command("powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", script)
	c.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
	_ = c.Run()
}

func shortcut(lnk string) {
	powershell(fmt.Sprintf(`$s=(New-Object -ComObject WScript.Shell).CreateShortcut('%s');$s.TargetPath='%s';$s.WorkingDirectory='%s';$s.IconLocation='%s,0';$s.Description='UltraNautic Hub';$s.Save()`,
		strings.ReplaceAll(lnk, "'", "''"), strings.ReplaceAll(installedExe, "'", "''"), strings.ReplaceAll(installDir, "'", "''"), strings.ReplaceAll(installedExe, "'", "''")))
}

func startMenu() string {
	return filepath.Join(os.Getenv("APPDATA"), `Microsoft\Windows\Start Menu\Programs\UltraNautic Hub.lnk`)
}
func desktopLnk() string { return filepath.Join(os.Getenv("USERPROFILE"), "Desktop", "UltraNautic Hub.lnk") }

// ultranautic-hub:// links open the app; Settings > Apps lists it with Uninstall
func register() {
	if k, _, err := registry.CreateKey(registry.CURRENT_USER, `Software\Classes\ultranautic-hub`, registry.ALL_ACCESS); err == nil {
		k.SetStringValue("", "URL:UltraNautic Hub")
		k.SetStringValue("URL Protocol", "")
		k.Close()
	}
	if k, _, err := registry.CreateKey(registry.CURRENT_USER, `Software\Classes\ultranautic-hub\shell\open\command`, registry.ALL_ACCESS); err == nil {
		k.SetStringValue("", `"`+installedExe+`" "%1"`)
		k.Close()
	}
	if k, _, err := registry.CreateKey(registry.CURRENT_USER, `Software\Microsoft\Windows\CurrentVersion\Uninstall\UltraNauticHub`, registry.ALL_ACCESS); err == nil {
		k.SetStringValue("DisplayName", NAME)
		k.SetStringValue("DisplayIcon", installedExe)
		k.SetStringValue("DisplayVersion", strconv.Itoa(VERSION))
		k.SetStringValue("Publisher", "Outernautica")
		k.SetStringValue("InstallLocation", installDir)
		k.SetStringValue("UninstallString", `"`+installedExe+`" --uninstall`)
		k.SetDWordValue("NoModify", 1)
		k.SetDWordValue("NoRepair", 1)
		k.Close()
	}
}

func uninstall() {
	if msg("Remove UltraNautic Hub from this PC? Your games and saves in the app are removed too (anything on your hub account stays).", 0x24) != 6 {
		return
	}
	os.Remove(startMenu())
	os.Remove(desktopLnk())
	registry.DeleteKey(registry.CURRENT_USER, `Software\Classes\ultranautic-hub\shell\open\command`)
	registry.DeleteKey(registry.CURRENT_USER, `Software\Classes\ultranautic-hub\shell\open`)
	registry.DeleteKey(registry.CURRENT_USER, `Software\Classes\ultranautic-hub\shell`)
	registry.DeleteKey(registry.CURRENT_USER, `Software\Classes\ultranautic-hub`)
	registry.DeleteKey(registry.CURRENT_USER, `Software\Microsoft\Windows\CurrentVersion\Uninstall\UltraNauticHub`)
	// the folder (with this running .exe) goes a moment after the app closes
	c := exec.Command("cmd", "/c", "ping -n 3 127.0.0.1 >nul & rmdir /s /q \""+installDir+"\"")
	c.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
	_ = c.Start()
	msg("UltraNautic Hub was removed.", 0x40)
}

// first run from Downloads: copy into the app folder, make the icons, start the installed copy
func install(self string) bool {
	if same(self, installedExe) {
		return false
	}
	os.MkdirAll(installDir, 0755)
	in, err := os.ReadFile(self)
	if err == nil {
		if err = os.WriteFile(installedExe+".tmp", in, 0755); err == nil {
			os.Remove(installedExe)
			err = os.Rename(installedExe+".tmp", installedExe)
		}
	}
	if err != nil { // the app is already open from the app folder: just use that one
		if _, e := os.Stat(installedExe); e != nil {
			return false
		}
	}
	register()
	shortcut(startMenu())
	shortcut(desktopLnk())
	c := exec.Command(installedExe, os.Args[1:]...)
	if c.Start() != nil {
		return false
	}
	return true
}

// a newer .exe on the hub's site replaces this one and the app restarts as it, by itself
func update(self string) {
	os.Remove(self + ".old")
	cl := &http.Client{Timeout: 20 * time.Second}
	r, err := cl.Get(SITE + "desktop/version.txt?t=" + strconv.FormatInt(time.Now().UnixNano(), 10))
	if err != nil {
		return
	}
	b, _ := io.ReadAll(io.LimitReader(r.Body, 64))
	r.Body.Close()
	v, _ := strconv.Atoi(strings.TrimSpace(string(b)))
	if v <= VERSION {
		return
	}
	w.Dispatch(func() { w.Eval(bar("Updating UltraNautic Hub…")) })
	cl.Timeout = 10 * time.Minute
	r, err = cl.Get(SITE + "desktop/UltraNauticHub.exe?t=" + strconv.FormatInt(time.Now().UnixNano(), 10))
	if err != nil || r.StatusCode != 200 {
		w.Dispatch(func() { w.Eval(bar("The update did not download. It tries again next time.")) })
		return
	}
	data, err := io.ReadAll(r.Body)
	r.Body.Close()
	if err != nil || len(data) < 1<<20 || data[0] != 'M' || data[1] != 'Z' {
		return
	}
	if os.WriteFile(self+".new", data, 0755) != nil {
		return
	}
	os.Remove(self + ".old")
	if os.Rename(self, self+".old") != nil {
		return
	}
	if os.Rename(self+".new", self) != nil {
		os.Rename(self+".old", self)
		return
	}
	w.Dispatch(func() { w.Eval(bar("Updated. Restarting…")) })
	time.Sleep(1200 * time.Millisecond)
	if exec.Command(self).Start() == nil {
		w.Dispatch(func() { w.Terminate() })
	}
}

func bar(t string) string {
	return `(function(){var b=document.getElementById('ndUpd');if(!b){b=document.createElement('div');b.id='ndUpd';b.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#0d2442;border-top:1px solid #21406a;color:#eef4fb;padding:12px 16px;font:15px system-ui,sans-serif';document.body.appendChild(b);}b.textContent=` + strconv.Quote(t) + `;})()`
}

// full screen: F11, or a game asking for it
func fullscreen(on bool) {
	h := uintptr(w.Window())
	if on == full || h == 0 {
		return
	}
	full = on
	if on {
		savedStyle, _, _ = pGetWindowLong.Call(h, ^uintptr(15)) // GWL_STYLE = -16
		pGetWindowRect.Call(h, uintptr(unsafe.Pointer(&savedRect[0])))
		mon, _, _ := pMonitorFromWin.Call(h, 2)
		var mi struct {
			Size               uint32
			Monitor, Work      [4]int32
			Flags              uint32
		}
		mi.Size = uint32(unsafe.Sizeof(mi))
		pGetMonitorInfo.Call(mon, uintptr(unsafe.Pointer(&mi)))
		pSetWindowLong.Call(h, ^uintptr(15), savedStyle&^0x00CF0000)
		pSetWindowPos.Call(h, 0, uintptr(mi.Monitor[0]), uintptr(mi.Monitor[1]), uintptr(mi.Monitor[2]-mi.Monitor[0]), uintptr(mi.Monitor[3]-mi.Monitor[1]), 0x0020|0x0040)
	} else {
		pSetWindowLong.Call(h, ^uintptr(15), savedStyle)
		pSetWindowPos.Call(h, 0, uintptr(savedRect[0]), uintptr(savedRect[1]), uintptr(savedRect[2]-savedRect[0]), uintptr(savedRect[3]-savedRect[1]), 0x0020|0x0040)
	}
}

var (
	linkRe   = regexp.MustCompile(`^ultranautic-hub://move/?\?c=([a-f0-9]{32})&k=([A-Za-z0-9_-]{43})$`)
	signinRe = regexp.MustCompile(`^ultranautic-hub://signin/?\?t=([A-Za-z0-9._~%-]{20,4000})$`)
	linkFile = filepath.Join(installDir, "link.txt")
	pending  string
)

// an ultranautic-hub:// link from the browser: "Bring my stuff" (move) or "Log in with Google" (signin)
func link(a string) (nav string, js string) {
	if m := linkRe.FindStringSubmatch(a); m != nil {
		return SITE + "app/move#c=" + m[1] + "&k=" + m[2], ""
	}
	if m := signinRe.FindStringSubmatch(a); m != nil {
		if t, err := url.QueryUnescape(m[1]); err == nil {
			return "", "setTimeout(function(){window.HubAccount&&HubAccount.fromApp(" + strconv.Quote(t) + ")},1500)"
		}
	}
	return "", ""
}

func linkArg() string {
	for _, a := range os.Args[1:] {
		if strings.HasPrefix(a, "ultranautic-hub://") {
			return a
		}
	}
	return ""
}

// one app window: a second start hands its link to the open window and brings it to the front
func already() bool {
	name, _ := windows.UTF16PtrFromString("UltraNauticHubApp")
	_, err := windows.CreateMutex(nil, false, name)
	if err != windows.ERROR_ALREADY_EXISTS {
		return false
	}
	if a := linkArg(); a != "" {
		os.WriteFile(linkFile, []byte(a), 0600)
	}
	cls, _ := windows.UTF16PtrFromString("webview")
	title, _ := windows.UTF16PtrFromString(NAME)
	h, _, _ := user32.NewProc("FindWindowW").Call(uintptr(unsafe.Pointer(cls)), uintptr(unsafe.Pointer(title)))
	if h != 0 {
		pShowWindow.Call(h, 9)
		user32.NewProc("SetForegroundWindow").Call(h)
	}
	return true
}

func watchLinks() {
	for {
		time.Sleep(700 * time.Millisecond)
		b, err := os.ReadFile(linkFile)
		if err != nil {
			continue
		}
		os.Remove(linkFile)
		nav, js := link(strings.TrimSpace(string(b)))
		w.Dispatch(func() {
			if nav != "" {
				w.Navigate(nav)
			} else if js != "" {
				w.Eval(js)
			}
		})
	}
}

func main() {
	self, _ := os.Executable()
	for _, a := range os.Args[1:] {
		if a == "--uninstall" {
			uninstall()
			return
		}
	}
	if install(self) {
		return
	}
	if already() {
		return
	}
	register() // keeps the links pointing here
	os.Remove(linkFile)

	w = webview2.NewWithOptions(webview2.WebViewOptions{
		DataPath:      filepath.Join(installDir, "data"),
		AutoFocus:     true,
		WindowOptions: webview2.WindowOptions{Title: NAME, Width: 1280, Height: 800, IconId: 1, Center: true},
	})
	if w == nil {
		if msg("UltraNautic Hub needs Microsoft Edge WebView2, which is missing on this PC. Open the download page now? Install it, then open UltraNautic Hub again.", 0x34) == 6 {
			open("https://go.microsoft.com/fwlink/p/?LinkId=2124703")
		}
		return
	}
	defer w.Destroy()
	pShowWindow.Call(uintptr(w.Window()), 3) // maximized

	w.Bind("__ndOpen", func(u string) {
		if p, err := url.Parse(u); err == nil && p.Scheme == "https" {
			open(u)
		}
	})
	w.Bind("__ndHub", func(path string) {
		if regexp.MustCompile(`^[A-Za-z0-9_./?=&%-]*$`).MatchString(path) && !strings.Contains(path, "..") {
			open(SITE + path)
		}
	})
	w.Bind("__ndFull", func(on bool) { w.Dispatch(func() { fullscreen(on) }) })
	w.Bind("__ndAwake", func(on bool) {
		if on {
			pSetExecState.Call(0x80000000 | 0x00000002 | 0x00000001)
		} else {
			pSetExecState.Call(0x80000000)
		}
	})
	// downloads from the hub's apps go to Downloads\UltraNautic
	w.Bind("__ndSaveStart", func(name string) bool {
		if dlFile != nil {
			dlFile.Close()
		}
		name = regexp.MustCompile(`[\\/:*?"<>|]`).ReplaceAllString(name, "_")
		if name == "" {
			name = "download"
		}
		dir := filepath.Join(os.Getenv("USERPROFILE"), "Downloads", "UltraNautic")
		os.MkdirAll(dir, 0755)
		p := filepath.Join(dir, name)
		ext := filepath.Ext(name)
		for i := 2; ; i++ {
			if _, err := os.Stat(p); err != nil {
				break
			}
			p = filepath.Join(dir, strings.TrimSuffix(name, ext)+" ("+strconv.Itoa(i)+")"+ext)
		}
		f, err := os.Create(p)
		if err != nil {
			return false
		}
		dlFile, dlName = f, p
		return true
	})
	w.Bind("__ndSaveChunk", func(b64 string) {
		if dlFile == nil {
			return
		}
		if b, err := base64.StdEncoding.DecodeString(b64); err == nil {
			dlFile.Write(b)
		}
	})
	w.Bind("__ndSaveEnd", func() string {
		if dlFile == nil {
			return ""
		}
		dlFile.Close()
		dlFile = nil
		exec.Command("explorer", "/select,", dlName).Start()
		return "Downloads\\UltraNautic"
	})

	// what the hub page sees: window.NauticApp, the same as in the Android app (only what a PC can do)
	w.Init(`(function(){if(window.NauticApp)return;var V=` + strconv.Itoa(VERSION) + `;
window.NauticDesktop={version:V};
window.NauticApp={desktop:true,version:function(){return V},
openInBrowser:function(u){__ndOpen(String(u))},
openHub:function(p){__ndHub(String(p))},
keepScreenOn:function(on){__ndAwake(!!on)},
setOrientation:function(){},
checkUpdate:function(){},
saveStart:function(n){__ndSaveStart(String(n));return true},
saveChunk:function(b){__ndSaveChunk(String(b))},
saveEnd:function(){__ndSaveEnd();return 'Downloads\\UltraNautic'}};
addEventListener('keydown',function(e){if(e.key==='F11'){e.preventDefault();window.__ndF=!window.__ndF;__ndFull(window.__ndF);}if(e.key==='Escape'&&window.__ndF){window.__ndF=false;__ndFull(false);}},true);
})();`)

	start := SITE
	if nav, js := link(linkArg()); nav != "" {
		start = nav
	} else if js != "" {
		w.Init("addEventListener('load',function(){" + js + "})")
	}
	w.Navigate(start)
	go update(self)
	go watchLinks()
	w.Run()
}
