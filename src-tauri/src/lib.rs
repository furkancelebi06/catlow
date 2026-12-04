mod platforms;

use serde::Serialize;
use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::TrayIconBuilder,
    AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, RunEvent, WebviewUrl, WebviewWindow,
    WebviewWindowBuilder, WindowEvent,
};

/// Masaüstü katmanının bilmesi gerekenler (mantıksal piksel, pencereye göre).
/// `ground`: Dock / görev çubuğunun üst kenarı — kediler bunun üstünde yürür.
#[derive(Serialize)]
struct ScreenInfo {
    width: f64,
    height: f64,
    ground: f64,
    left: f64,
    right: f64,
}

/// Katman penceresinin ekrandaki gerçek sol-üst köşesi (mantıksal piksel).
/// macOS pencereyi istediğimiz yerden kaydırabildiği için hesaplar buna göre yapılır.
fn origin(window: &WebviewWindow, s: f64) -> (f64, f64) {
    match window.inner_position() {
        Ok(p) => (p.x as f64 / s, p.y as f64 / s),
        Err(_) => (0.0, 0.0),
    }
}

fn monitor_of(window: &WebviewWindow) -> Result<tauri::Monitor, String> {
    match window.current_monitor().map_err(|e| e.to_string())? {
        Some(m) => Ok(m),
        None => window
            .primary_monitor()
            .map_err(|e| e.to_string())?
            .ok_or_else(|| "ekran bulunamadı".to_string()),
    }
}

#[tauri::command]
fn screen_info(window: WebviewWindow) -> Result<ScreenInfo, String> {
    let monitor = monitor_of(&window)?;
    let s = monitor.scale_factor();
    let (ox, oy) = origin(&window, s);
    let wa = monitor.work_area();
    let left = wa.position.x as f64 / s - ox;
    let top = wa.position.y as f64 / s - oy;
    let size = window.inner_size().map_err(|e| e.to_string())?;
    Ok(ScreenInfo {
        width: size.width as f64 / s,
        height: size.height as f64 / s,
        ground: top + wa.size.height as f64 / s,
        left,
        right: left + wa.size.width as f64 / s,
    })
}

/// Kedilerin çıkabileceği pencere kenarları, katman penceresinin koordinatlarında.
#[tauri::command]
fn platforms(window: WebviewWindow) -> Result<Vec<platforms::Platform>, String> {
    let monitor = monitor_of(&window)?;
    let s = monitor.scale_factor();
    let (ox, oy) = origin(&window, s);
    // Menü çubuğunun altı; tam ekran pencerelerin üst kenarı da sayılsın.
    let top = monitor.work_area().position.y as f64 / s - oy;
    let mut wins = platforms::list_windows(s);
    for w in &mut wins {
        w.x -= ox;
        w.y -= oy;
    }
    Ok(platforms::compute(&wins, top - 4.0))
}

/// İmlecin katman penceresine göre konumu (mantıksal piksel).
/// Katman tıklamaları arkaya geçirirken fare olayı almaz; kedinin üstüne
/// gelinip gelinmediğini bununla anlarız.
#[tauri::command]
fn cursor(window: WebviewWindow) -> Option<(f64, f64)> {
    let p = window.cursor_position().ok()?;
    let o = window.inner_position().ok()?;
    let s = window.scale_factor().ok()?;
    Some(((p.x - o.x as f64) / s, (p.y - o.y as f64) / s))
}

/// true: katman fareyi yakalar (kedi sürüklenebilir), false: tıklamalar arkaya geçer.
#[tauri::command]
fn set_capture(window: WebviewWindow, on: bool) -> Result<(), String> {
    window.set_ignore_cursor_events(!on).map_err(|e| e.to_string())
}

/// Tüm ekranı kaplayan, şeffaf, tıklamaları arkaya geçiren kedi katmanı.
fn create_overlay(app: &AppHandle) -> tauri::Result<()> {
    let Some(monitor) = app.primary_monitor()? else {
        return Ok(());
    };
    let pos = *monitor.position();
    let size = *monitor.size();

    let win = WebviewWindowBuilder::new(app, "overlay", WebviewUrl::App("overlay.html".into()))
        .title("Catlow")
        .transparent(true)
        .decorations(false)
        .shadow(false)
        .always_on_top(true)
        .skip_taskbar(true)
        .resizable(false)
        .focused(false)
        .focusable(false)
        .visible_on_all_workspaces(true)
        .build()?;
    win.set_ignore_cursor_events(true)?;

    // macOS: Dock'un da üstünde dur (Dock'un arkasında kalmasın), tüm masaüstlerinde
    // ve tam ekran uygulamaların yanında görün, Cmd+` ile dolaşılan pencerelere girme.
    #[cfg(target_os = "macos")]
    {
        use objc2::{msg_send, runtime::AnyObject};
        const STATUS_WINDOW_LEVEL: isize = 25; // Dock = 20
        const BEHAVIOR: usize = (1 << 0) | (1 << 4) | (1 << 6) | (1 << 8);
        if let Ok(ns) = win.ns_window() {
            let ns = ns as *mut AnyObject;
            unsafe {
                let _: () = msg_send![&*ns, setLevel: STATUS_WINDOW_LEVEL];
                let _: () = msg_send![&*ns, setCollectionBehavior: BEHAVIOR];
            }
        }
    }
    // Seviye ayarlandıktan sonra yerleştir: macOS artık menü çubuğu yüzünden kaydırmaz.
    win.set_position(PhysicalPosition::new(pos.x, pos.y))?;
    win.set_size(PhysicalSize::new(size.width, size.height))?;
    Ok(())
}

fn show_studio(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("studio") {
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
    }
}

fn create_tray(app: &AppHandle) -> tauri::Result<()> {
    let open = MenuItem::with_id(app, "open", "Kedi Atölyesi…", true, None::<&str>)?;
    let toggle = MenuItem::with_id(app, "toggle", "Kedileri gizle", true, None::<&str>)?;
    let release = MenuItem::with_id(app, "release", "Tüm kedileri serbest bırak", true, None::<&str>)?;
    let sep = PredefinedMenuItem::separator(app)?;
    let quit = MenuItem::with_id(app, "quit", "Catlow'dan çık", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&open, &toggle, &release, &sep, &quit])?;

    let toggle_item = toggle.clone();
    let mut tray = TrayIconBuilder::with_id("catlow")
        .tooltip("Catlow")
        .menu(&menu)
        .show_menu_on_left_click(true)
        .on_menu_event(move |app, event| match event.id().as_ref() {
            "open" => show_studio(app),
            "toggle" => {
                if let Some(o) = app.get_webview_window("overlay") {
                    let visible = o.is_visible().unwrap_or(true);
                    let _ = if visible { o.hide() } else { o.show() };
                    let _ = toggle_item.set_text(if visible { "Kedileri göster" } else { "Kedileri gizle" });
                }
            }
            "release" => {
                let _ = app.emit_to("overlay", "release-all", ());
            }
            "quit" => app.exit(0),
            _ => {}
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app)?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![screen_info, platforms, cursor, set_capture])
        .setup(|app| {
            let handle = app.handle();
            create_overlay(handle)?;
            create_tray(handle)?;
            Ok(())
        })
        // Atölye penceresi kapatılınca uygulama kapanmasın, kediler kalsın.
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                if window.label() == "studio" {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .build(tauri::generate_context!())
        .expect("Catlow başlatılamadı")
        .run(|app, event| {
            #[cfg(target_os = "macos")]
            if let RunEvent::Reopen { .. } = event {
                show_studio(app);
            }
            let _ = (app, &event);
        });
}
