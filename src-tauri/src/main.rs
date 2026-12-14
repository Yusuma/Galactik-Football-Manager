// Application PC de Galactik Manager : une fenêtre qui affiche le jeu web (dossier dist).
// Sous Windows, pas de console noire derrière la fenêtre du jeu.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("impossible de lancer Galactik Manager");
}
