use sysinfo::{System, Disks, Networks};
use crate::db::models::SystemMetrics;

/// Build a SystemMetrics snapshot.
/// Caller must maintain and refresh a `sysinfo::System` instance.
pub fn get_metrics(sys: &mut System) -> SystemMetrics {
    sys.refresh_cpu_usage();
    sys.refresh_memory();

    let cpu_percent = sys.global_cpu_usage();
    let ram_used = sys.used_memory() as f64;
    let ram_total = sys.total_memory() as f64;
    let ram_percent = if ram_total > 0.0 {
        (ram_used / ram_total * 100.0) as f32
    } else {
        0.0
    };

    // Disk info
    let mut disks = Disks::new_with_refreshed_list();
    disks.refresh(true);
    let (disk_free_gb, disk_total_gb, disk_percent) = disks
        .iter()
        .find(|d| d.mount_point().to_string_lossy().starts_with("C"))
        .map(|d| {
            let free = d.available_space() as f64 / 1_073_741_824.0;
            let total = d.total_space() as f64 / 1_073_741_824.0;
            let pct = if total > 0.0 {
                ((total - free) / total * 100.0) as f32
            } else {
                0.0
            };
            (free, total, pct)
        })
        .unwrap_or((0.0, 0.0, 0.0));

    // Network stats
    let mut networks = Networks::new_with_refreshed_list();
    networks.refresh(true);
    let (net_up, net_down) = networks
        .iter()
        .fold((0u64, 0u64), |(up, down), (_, data)| {
            (up + data.transmitted(), down + data.received())
        });

    SystemMetrics {
        cpu_percent,
        ram_used_gb: ram_used / 1_073_741_824.0,
        ram_total_gb: ram_total / 1_073_741_824.0,
        ram_percent,
        net_upload_kbps: net_up as f64 / 1024.0,
        net_download_kbps: net_down as f64 / 1024.0,
        disk_free_gb,
        disk_total_gb,
        disk_percent,
    }
}
