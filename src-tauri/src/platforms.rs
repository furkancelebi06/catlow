//! Açık pencerelerin üst kenarlarını bulur: kedilerin çıkıp oturabileceği "raflar".
//! Önde duran pencerelerin kapattığı kısımlar çıkarılır, sadece görünen kenarlar kalır.

use serde::Serialize;

/// Bir pencere (ekran koordinatları, mantıksal piksel, önden arkaya sıralı).
pub struct Win {
    pub id: u64,
    pub x: f64,
    pub y: f64,
    pub w: f64,
    pub h: f64,
}

/// Kedinin üstüne çıkabileceği görünür kenar parçası.
#[derive(Serialize, Clone)]
pub struct Platform {
    /// Pencerenin kimliği — pencere taşınınca kedi onu takip eder.
    pub id: u64,
    /// Pencerenin sol kenarı (kedi konumunu buna göre saklar).
    pub wx: f64,
    pub x1: f64,
    pub x2: f64,
    pub y: f64,
}

const MIN_WIDTH: f64 = 70.0;
/// Bir kedinin boyu kadar pay: kenarın hemen üstü başka pencereyle kaplıysa da sayma.
const HEADROOM: f64 = 45.0;

pub fn compute(wins: &[Win], min_y: f64) -> Vec<Platform> {
    let mut out = Vec::new();
    for (i, w) in wins.iter().enumerate() {
        if w.y < min_y {
            continue;
        }
        let mut spans = vec![(w.x, w.x + w.w)];
        for front in &wins[..i] {
            if front.y - HEADROOM <= w.y && w.y <= front.y + front.h {
                spans = subtract(&spans, front.x, front.x + front.w);
                if spans.is_empty() {
                    break;
                }
            }
        }
        for (x1, x2) in spans {
            if x2 - x1 >= MIN_WIDTH {
                out.push(Platform { id: w.id, wx: w.x, x1, x2, y: w.y });
            }
        }
    }
    out
}

fn subtract(spans: &[(f64, f64)], a: f64, b: f64) -> Vec<(f64, f64)> {
    let mut out = Vec::new();
    for &(s, e) in spans {
        if b <= s || a >= e {
            out.push((s, e));
            continue;
        }
        if a > s {
            out.push((s, a));
        }
        if b < e {
            out.push((b, e));
        }
    }
    out
}

// ---------------------------------------------------------------- macOS
#[cfg(target_os = "macos")]
pub fn list_windows(_scale: f64) -> Vec<Win> {
    use core_foundation::base::{CFType, TCFType};
    use core_foundation::dictionary::CFDictionary;
    use core_foundation::number::CFNumber;
    use core_foundation::string::CFString;
    use core_graphics::window::{
        copy_window_info, kCGNullWindowID, kCGWindowAlpha, kCGWindowBounds, kCGWindowLayer,
        kCGWindowListExcludeDesktopElements, kCGWindowListOptionOnScreenOnly, kCGWindowNumber,
        kCGWindowOwnerPID,
    };

    let Some(arr) = copy_window_info(
        kCGWindowListOptionOnScreenOnly | kCGWindowListExcludeDesktopElements,
        kCGNullWindowID,
    ) else {
        return Vec::new();
    };

    let key = |k| unsafe { CFString::wrap_under_get_rule(k) };
    let (k_layer, k_bounds, k_pid, k_num, k_alpha) = unsafe {
        (
            key(kCGWindowLayer),
            key(kCGWindowBounds),
            key(kCGWindowOwnerPID),
            key(kCGWindowNumber),
            key(kCGWindowAlpha),
        )
    };
    let num = |d: &CFDictionary<CFString, CFType>, k: &CFString| -> Option<f64> {
        d.find(k).and_then(|v| v.downcast::<CFNumber>()).and_then(|n| n.to_f64())
    };

    let me = std::process::id() as f64;
    let mut out = Vec::new();
    for item in arr.iter() {
        let d: CFDictionary<CFString, CFType> =
            unsafe { CFDictionary::wrap_under_get_rule(*item as _) };
        if num(&d, &k_layer) != Some(0.0) || num(&d, &k_pid) == Some(me) {
            continue;
        }
        if num(&d, &k_alpha).unwrap_or(1.0) < 0.1 {
            continue;
        }
        let Some(b) = d.find(&k_bounds).and_then(|v| v.downcast::<CFDictionary>()) else {
            continue;
        };
        let b: CFDictionary<CFString, CFType> =
            unsafe { CFDictionary::wrap_under_get_rule(b.as_concrete_TypeRef()) };
        let f = |name: &'static str| num(&b, &CFString::from_static_string(name)).unwrap_or(0.0);
        let (x, y, w, h) = (f("X"), f("Y"), f("Width"), f("Height"));
        if w < 160.0 || h < 100.0 {
            continue;
        }
        out.push(Win { id: num(&d, &k_num).unwrap_or(0.0) as u64, x, y, w, h });
    }
    out
}

// ---------------------------------------------------------------- Windows
#[cfg(target_os = "windows")]
pub fn list_windows(scale: f64) -> Vec<Win> {
    use windows::core::BOOL;
    use windows::Win32::Foundation::{HWND, LPARAM, RECT};
    use windows::Win32::Graphics::Dwm::{
        DwmGetWindowAttribute, DWMWA_CLOAKED, DWMWA_EXTENDED_FRAME_BOUNDS,
    };
    use windows::Win32::UI::WindowsAndMessaging::{
        EnumWindows, GetWindowLongW, GetWindowRect, GetWindowTextLengthW,
        GetWindowThreadProcessId, IsIconic, IsWindowVisible, GWL_EXSTYLE, WS_EX_TOOLWINDOW,
    };

    unsafe extern "system" fn collect(hwnd: HWND, lp: LPARAM) -> BOOL {
        let list = &mut *(lp.0 as *mut Vec<HWND>);
        list.push(hwnd);
        true.into()
    }

    let mut handles: Vec<HWND> = Vec::new();
    unsafe {
        let _ = EnumWindows(Some(collect), LPARAM(&mut handles as *mut _ as isize));
    }

    let me = std::process::id();
    let mut out = Vec::new();
    for h in handles {
        unsafe {
            if !IsWindowVisible(h).as_bool() || IsIconic(h).as_bool() {
                continue;
            }
            if GetWindowTextLengthW(h) == 0 {
                continue;
            }
            if (GetWindowLongW(h, GWL_EXSTYLE) as u32) & WS_EX_TOOLWINDOW.0 != 0 {
                continue;
            }
            let mut pid = 0u32;
            GetWindowThreadProcessId(h, Some(&mut pid));
            if pid == me {
                continue;
            }
            let mut cloaked = 0u32;
            let _ = DwmGetWindowAttribute(
                h,
                DWMWA_CLOAKED,
                &mut cloaked as *mut _ as *mut _,
                std::mem::size_of::<u32>() as u32,
            );
            if cloaked != 0 {
                continue;
            }
            let mut r = RECT::default();
            if DwmGetWindowAttribute(
                h,
                DWMWA_EXTENDED_FRAME_BOUNDS,
                &mut r as *mut _ as *mut _,
                std::mem::size_of::<RECT>() as u32,
            )
            .is_err()
            {
                let _ = GetWindowRect(h, &mut r);
            }
            let (x, y) = (r.left as f64 / scale, r.top as f64 / scale);
            let (w, hgt) = ((r.right - r.left) as f64 / scale, (r.bottom - r.top) as f64 / scale);
            if w < 160.0 || hgt < 100.0 {
                continue;
            }
            out.push(Win { id: h.0 as usize as u64, x, y, w, h: hgt });
        }
    }
    out
}

#[cfg(not(any(target_os = "macos", target_os = "windows")))]
pub fn list_windows(_scale: f64) -> Vec<Win> {
    Vec::new()
}
