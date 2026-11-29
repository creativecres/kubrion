use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Default, Debug, Serialize, Deserialize)]
pub struct SpreadsheetEngine {
    aliases: HashMap<String, f64>,
}

impl SpreadsheetEngine {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn set_alias(&mut self, alias: &str, value: f64) {
        self.aliases.insert(alias.to_lowercase(), value);
    }

    pub fn get_alias(&self, alias: &str) -> Option<f64> {
        self.aliases.get(&alias.to_lowercase()).copied()
    }

    pub fn list_aliases(&self) -> HashMap<String, f64> {
        self.aliases.clone()
    }

    /// Evalúa expresiones paramétricas de FreeCAD como "=Spreadsheet.AnchoMesa + 50"
    pub fn evaluate(&self, expr: &str) -> Result<f64, String> {
        let trimmed = expr.trim();
        if trimmed.is_empty() {
            return Ok(0.0);
        }

        // Si empieza por '=', es una fórmula paramétrica de FreeCAD
        let content = if let Some(stripped) = trimmed.strip_prefix('=') {
            stripped.trim()
        } else {
            trimmed
        };

        // Reemplazar alias conocidos
        let mut resolved = content.to_string();
        for (alias, val) in &self.aliases {
            let token_with_prefix = format!("spreadsheet.{}", alias);
            resolved = resolved.replace(&token_with_prefix, &val.to_string());
            resolved = resolved.replace(alias, &val.to_string());
        }

        // Evaluar expresión aritmética básica (+, -, *, /)
        Self::eval_simple_math(&resolved)
    }

    fn eval_simple_math(expr: &str) -> Result<f64, String> {
        let clean = expr.replace(' ', "");

        // Suma y resta
        if let Some(pos) = clean.rfind('+') {
            if pos > 0 {
                let left = Self::eval_simple_math(&clean[..pos])?;
                let right = Self::eval_simple_math(&clean[pos + 1..])?;
                return Ok(left + right);
            }
        }

        if let Some(pos) = clean.rfind('-') {
            if pos > 0 {
                let left = Self::eval_simple_math(&clean[..pos])?;
                let right = Self::eval_simple_math(&clean[pos + 1..])?;
                return Ok(left - right);
            }
        }

        // Multiplicación y división
        if let Some(pos) = clean.rfind('*') {
            let left = Self::eval_simple_math(&clean[..pos])?;
            let right = Self::eval_simple_math(&clean[pos + 1..])?;
            return Ok(left * right);
        }

        if let Some(pos) = clean.rfind('/') {
            let left = Self::eval_simple_math(&clean[..pos])?;
            let right = Self::eval_simple_math(&clean[pos + 1..])?;
            if right.abs() < 1e-9 {
                return Err("División por cero en fórmula CAD.".into());
            }
            return Ok(left / right);
        }

        clean.parse::<f64>().map_err(|_| format!("No se pudo evaluar el valor numérico '{}'", expr))
    }
}

