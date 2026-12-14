// Application PC de Galactik Manager : une fenêtre qui affiche le jeu web (dossier dist).
// Sous Windows, pas de console noire derrière la fenêtre du jeu.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    let app = tauri::Builder::default();
    // Mise à jour automatique (vérification sur GitHub, installation, redémarrage).
    #[cfg(feature = "updater")]
    let app = app
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init());
    app.run(tauri::generate_context!())
        .expect("impossible de lancer Galactik Manager");
}
