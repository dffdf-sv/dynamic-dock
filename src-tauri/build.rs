use std::fs;
use std::path::Path;

fn push_u16(output: &mut Vec<u8>, value: u16) {
    output.extend_from_slice(&value.to_le_bytes());
}

fn push_u32(output: &mut Vec<u8>, value: u32) {
    output.extend_from_slice(&value.to_le_bytes());
}

fn inside_round_rect(x: i32, y: i32, left: i32, top: i32, right: i32, bottom: i32, radius: i32) -> bool {
    if x < left || x > right || y < top || y > bottom {
        return false;
    }

    let cx = if x < left + radius {
        left + radius
    } else if x > right - radius {
        right - radius
    } else {
        x
    };
    let cy = if y < top + radius {
        top + radius
    } else if y > bottom - radius {
        bottom - radius
    } else {
        y
    };

    let dx = x - cx;
    let dy = y - cy;
    dx * dx + dy * dy <= radius * radius
}

fn make_icon() -> Vec<u8> {
    const SIZE: usize = 32;
    let mut pixels = Vec::with_capacity(SIZE * SIZE * 4);

    // A compact Dynamic Dock mark: dark rounded tile, island pill and three dock tiles.
    // ICO DIB pixel rows are stored bottom-up.
    for y in (0..SIZE as i32).rev() {
        for x in 0..SIZE as i32 {
            // BGRA order for a 32-bit Windows DIB.
            let mut color = [0u8, 0, 0, 0];

            if inside_round_rect(x, y, 0, 0, 31, 31, 7) {
                color = [27, 25, 18, 255];
            }

            if inside_round_rect(x, y, 5, 6, 26, 16, 5) {
                color = [7, 7, 10, 255];
            }

            // Fine violet edge around the island.
            if inside_round_rect(x, y, 5, 6, 26, 16, 5)
                && !inside_round_rect(x, y, 6, 7, 25, 15, 4)
            {
                color = [153, 145, 255, 255];
            }

            // Purple activity dot and a soft status line.
            if (x - 8) * (x - 8) + (y - 11) * (y - 11) <= 2 {
                color = [170, 160, 255, 255];
            }
            if inside_round_rect(x, y, 12, 10, 22, 12, 1) {
                color = [125, 128, 151, 255];
            }

            // Three minimal dock tiles.
            let tiles = [
                (5, 20, 11, 27, [255, 145, 145, 255]),
                (13, 20, 19, 27, [226, 184, 125, 255]),
                (21, 20, 27, 27, [156, 205, 255, 255]),
            ];
            for (left, top, right, bottom, accent) in tiles {
                if inside_round_rect(x, y, left, top, right, bottom, 2) {
                    color = [49, 48, 62, 255];
                    if inside_round_rect(x, y, left + 2, top + 2, right - 2, bottom - 2, 1) {
                        color = accent;
                    }
                }
            }

            pixels.extend_from_slice(&color);
        }
    }

    // 1-bpp AND mask: a fully opaque mask is represented by zero bits.
    let mask = vec![0u8; (SIZE / 8) * SIZE];
    let image_size = 40 + pixels.len() as u32 + mask.len() as u32;

    let mut icon = Vec::with_capacity(22 + image_size as usize);

    // ICONDIR
    push_u16(&mut icon, 0); // reserved
    push_u16(&mut icon, 1); // icon resource
    push_u16(&mut icon, 1); // one image

    // ICONDIRENTRY
    icon.push(SIZE as u8);
    icon.push(SIZE as u8);
    icon.push(0); // palette colours
    icon.push(0);
    push_u16(&mut icon, 1); // planes
    push_u16(&mut icon, 32); // bits per pixel
    push_u32(&mut icon, image_size);
    push_u32(&mut icon, 22); // image data offset

    // BITMAPINFOHEADER
    push_u32(&mut icon, 40);
    push_u32(&mut icon, SIZE as u32);
    push_u32(&mut icon, (SIZE * 2) as u32); // XOR bitmap + AND mask
    push_u16(&mut icon, 1);
    push_u16(&mut icon, 32);
    push_u32(&mut icon, 0); // BI_RGB
    push_u32(&mut icon, (pixels.len() + mask.len()) as u32);
    push_u32(&mut icon, 2835); // 72 DPI
    push_u32(&mut icon, 2835);
    push_u32(&mut icon, 0);
    push_u32(&mut icon, 0);

    icon.extend_from_slice(&pixels);
    icon.extend_from_slice(&mask);
    icon
}

fn ensure_windows_icon() {
    let manifest_dir = Path::new(env!("CARGO_MANIFEST_DIR"));
    let icon_path = manifest_dir.join("icons").join("icon.ico");

    // Keep a developer-provided icon when one already exists.
    if icon_path.exists() {
        return;
    }

    fs::create_dir_all(icon_path.parent().expect("icon directory is missing"))
        .expect("could not create Tauri icons directory");
    fs::write(&icon_path, make_icon()).expect("could not generate the default Windows icon");
}

fn main() {
    ensure_windows_icon();
    tauri_build::build();
}
