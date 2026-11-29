// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod cad_engine;

use cad_engine::dag::{CadEntityNode, CadNodeKind, DependencyGraph};
use cad_engine::sketcher_solver::{Constraint2D, Point2D, SketcherSolver, SolveResult};
use cad_engine::spreadsheet_engine::SpreadsheetEngine;
use std::sync::Mutex;
use tauri::State;

struct CadAppState {
    dag: Mutex<DependencyGraph>,
    spreadsheet: Mutex<SpreadsheetEngine>,
}

#[tauri::command]
fn cad_recompute_document(state: State<'_, CadAppState>) -> Result<Vec<String>, String> {
    let mut dag = state.dag.lock().map_err(|e| e.to_string())?;
    dag.recompute()
}

#[tauri::command]
fn cad_add_node(
    id: String,
    label: String,
    kind_str: String,
    state: State<'_, CadAppState>,
) -> Result<(), String> {
    let mut dag = state.dag.lock().map_err(|e| e.to_string())?;
    let kind = match kind_str.as_str() {
        "body" => CadNodeKind::Body,
        "sketch" => CadNodeKind::Sketch { dnf_solved: true },
        "pad" => CadNodeKind::Pad { length: 50.0, symmetric: false },
        "pocket" => CadNodeKind::Pocket { depth: 15.0 },
        "box" => CadNodeKind::PrimitiveBox { length: 500.0, width: 350.0, height: 200.0 },
        _ => CadNodeKind::Document,
    };
    dag.add_node(CadEntityNode {
        id,
        label,
        kind,
        is_dirty: true,
    });
    Ok(())
}

#[tauri::command]
fn cad_add_dependency(
    parent_id: String,
    child_id: String,
    state: State<'_, CadAppState>,
) -> Result<(), String> {
    let mut dag = state.dag.lock().map_err(|e| e.to_string())?;
    dag.add_dependency(&parent_id, &child_id);
    Ok(())
}

#[tauri::command]
fn sketcher_solve_constraints(
    points: Vec<Point2D>,
    constraints: Vec<Constraint2D>,
) -> Result<SolveResult, String> {
    let mut solver = SketcherSolver::new(points, constraints);
    let result = solver.solve(100, 1e-4);
    Ok(result)
}

#[tauri::command]
fn spreadsheet_set_alias(
    alias: String,
    value: f64,
    state: State<'_, CadAppState>,
) -> Result<(), String> {
    let mut sheet = state.spreadsheet.lock().map_err(|e| e.to_string())?;
    sheet.set_alias(&alias, value);
    Ok(())
}

#[tauri::command]
fn spreadsheet_evaluate(
    expr: String,
    state: State<'_, CadAppState>,
) -> Result<f64, String> {
    let sheet = state.spreadsheet.lock().map_err(|e| e.to_string())?;
    sheet.evaluate(&expr)
}

fn main() {
    let app_state = CadAppState {
        dag: Mutex::new(DependencyGraph::new()),
        spreadsheet: Mutex::new(SpreadsheetEngine::new()),
    };

    tauri::Builder::default()
        .manage(app_state)
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            cad_recompute_document,
            cad_add_node,
            cad_add_dependency,
            sketcher_solve_constraints,
            spreadsheet_set_alias,
            spreadsheet_evaluate
        ])
        .run(tauri::generate_context!())
        .expect("error while running KUBRION FreeCAD native application");
}
