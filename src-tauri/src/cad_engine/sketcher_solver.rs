use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Point2D {
    pub x: f64,
    pub y: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum Constraint2D {
    Coincident { p1: usize, p2: usize },
    Horizontal { p1: usize, p2: usize },
    Vertical { p1: usize, p2: usize },
    Parallel { l1_p1: usize, l1_p2: usize, l2_p1: usize, l2_p2: usize },
    Perpendicular { l1_p1: usize, l1_p2: usize, l2_p1: usize, l2_p2: usize },
    EqualLength { l1_p1: usize, l1_p2: usize, l2_p1: usize, l2_p2: usize },
    Lock { p: usize, x: f64, y: f64 },
    Distance { p1: usize, p2: usize, target: f64 },
    HorizontalDistance { p1: usize, p2: usize, target: f64 },
    VerticalDistance { p1: usize, p2: usize, target: f64 },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SolveResult {
    pub points: Vec<Point2D>,
    pub dof: i32,
    pub converged: bool,
    pub iterations: usize,
    pub max_residual: f64,
}

#[derive(Default)]
pub struct SketcherSolver {
    pub points: Vec<Point2D>,
    pub constraints: Vec<Constraint2D>,
}

impl SketcherSolver {
    pub fn new(points: Vec<Point2D>, constraints: Vec<Constraint2D>) -> Self {
        Self { points, constraints }
    }

    /// Calcula los grados de libertad restantes del croquis: DoF = 2*N - C
    pub fn calculate_dof(&self) -> i32 {
        let total_degrees = (self.points.len() * 2) as i32;
        let mut constrained_degrees = 0;

        for c in &self.constraints {
            match c {
                Constraint2D::Lock { .. } => constrained_degrees += 2,
                _ => constrained_degrees += 1,
            }
        }

        (total_degrees - constrained_degrees).max(0)
    }

    /// Resuelve el sistema iterativamente por relajación geométrica
    pub fn solve(&mut self, max_iterations: usize, tolerance: f64) -> SolveResult {
        let mut converged = false;
        let mut final_residual = 0.0;
        let mut iterations_run = 0;

        for iter in 0..max_iterations {
            iterations_run = iter + 1;
            let mut max_err: f64 = 0.0;

            for constraint in &self.constraints {
                match *constraint {
                    Constraint2D::Coincident { p1, p2 } => {
                        let mx = (self.points[p1].x + self.points[p2].x) / 2.0;
                        let my = (self.points[p1].y + self.points[p2].y) / 2.0;
                        let err = (self.points[p1].x - self.points[p2].x).hypot(self.points[p1].y - self.points[p2].y);
                        max_err = max_err.max(err);
                        self.points[p1].x = mx;
                        self.points[p1].y = my;
                        self.points[p2].x = mx;
                        self.points[p2].y = my;
                    }
                    Constraint2D::Horizontal { p1, p2 } => {
                        let my = (self.points[p1].y + self.points[p2].y) / 2.0;
                        let err = (self.points[p1].y - self.points[p2].y).abs();
                        max_err = max_err.max(err);
                        self.points[p1].y = my;
                        self.points[p2].y = my;
                    }
                    Constraint2D::Vertical { p1, p2 } => {
                        let mx = (self.points[p1].x + self.points[p2].x) / 2.0;
                        let err = (self.points[p1].x - self.points[p2].x).abs();
                        max_err = max_err.max(err);
                        self.points[p1].x = mx;
                        self.points[p2].x = mx;
                    }
                    Constraint2D::Lock { p, x, y } => {
                        let err = (self.points[p].x - x).hypot(self.points[p].y - y);
                        max_err = max_err.max(err);
                        self.points[p].x = x;
                        self.points[p].y = y;
                    }
                    Constraint2D::Distance { p1, p2, target } => {
                        let dx = self.points[p2].x - self.points[p1].x;
                        let dy = self.points[p2].y - self.points[p1].y;
                        let cur_dist = dx.hypot(dy);
                        let err = (cur_dist - target).abs();
                        max_err = max_err.max(err);

                        if cur_dist > 1e-7 {
                            let diff = (target - cur_dist) / (2.0 * cur_dist);
                            self.points[p1].x -= dx * diff;
                            self.points[p1].y -= dy * diff;
                            self.points[p2].x += dx * diff;
                            self.points[p2].y += dy * diff;
                        }
                    }
                    Constraint2D::HorizontalDistance { p1, p2, target } => {
                        let dx = self.points[p2].x - self.points[p1].x;
                        let cur_dist = dx.abs();
                        let err = (cur_dist - target).abs();
                        max_err = max_err.max(err);

                        let sign = if dx >= 0.0 { 1.0 } else { -1.0 };
                        let center_x = (self.points[p1].x + self.points[p2].x) / 2.0;
                        self.points[p1].x = center_x - (target / 2.0) * sign;
                        self.points[p2].x = center_x + (target / 2.0) * sign;
                    }
                    Constraint2D::VerticalDistance { p1, p2, target } => {
                        let dy = self.points[p2].y - self.points[p1].y;
                        let cur_dist = dy.abs();
                        let err = (cur_dist - target).abs();
                        max_err = max_err.max(err);

                        let sign = if dy >= 0.0 { 1.0 } else { -1.0 };
                        let center_y = (self.points[p1].y + self.points[p2].y) / 2.0;
                        self.points[p1].y = center_y - (target / 2.0) * sign;
                        self.points[p2].y = center_y + (target / 2.0) * sign;
                    }
                    _ => {}
                }
            }

            final_residual = max_err;
            if max_err < tolerance {
                converged = true;
                break;
            }
        }

        SolveResult {
            points: self.points.clone(),
            dof: self.calculate_dof(),
            converged,
            iterations: iterations_run,
            max_residual: final_residual,
        }
    }
}

