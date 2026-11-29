use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet, VecDeque};

#[derive(Clone, Debug, Serialize, Deserialize)]
pub enum CadNodeKind {
    Document,
    Body,
    Origin,
    Sketch { dnf_solved: bool },
    Pad { length: f64, symmetric: bool },
    Pocket { depth: f64 },
    Hole { diameter: f64, depth: f64 },
    PrimitiveBox { length: f64, width: f64, height: f64 },
    PrimitiveCylinder { radius: f64, height: f64 },
    CabinetUnit { width: f64, height: f64, depth: f64 },
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct CadEntityNode {
    pub id: String,
    pub label: String,
    pub kind: CadNodeKind,
    pub is_dirty: bool,
}

#[derive(Default, Serialize, Deserialize)]
pub struct DependencyGraph {
    nodes: HashMap<String, CadEntityNode>,
    // adjacency list: parent_id -> list of child_ids that depend on it
    edges: HashMap<String, Vec<String>>,
    // reverse adjacency list: child_id -> list of parent_ids it depends on
    in_edges: HashMap<String, Vec<String>>,
}

impl DependencyGraph {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn add_node(&mut self, node: CadEntityNode) {
        let id = node.id.clone();
        self.nodes.insert(id.clone(), node);
        self.edges.entry(id.clone()).or_default();
        self.in_edges.entry(id).or_default();
    }

    pub fn add_dependency(&mut self, parent_id: &str, child_id: &str) {
        if self.nodes.contains_key(parent_id) && self.nodes.contains_key(child_id) {
            self.edges.entry(parent_id.to_string()).or_default().push(child_id.to_string());
            self.in_edges.entry(child_id.to_string()).or_default().push(parent_id.to_string());
        }
    }

    pub fn mark_dirty(&mut self, node_id: &str) {
        if let Some(node) = self.nodes.get_mut(node_id) {
            node.is_dirty = true;
        }
        // Marcar recursivamente todos los descendientes como dirty
        let mut queue = VecDeque::new();
        queue.push_back(node_id.to_string());
        let mut visited = HashSet::new();

        while let Some(current) = queue.pop_front() {
            if visited.insert(current.clone()) {
                if let Some(children) = self.edges.get(&current) {
                    for child in children {
                        if let Some(child_node) = self.nodes.get_mut(child) {
                            child_node.is_dirty = true;
                        }
                        queue.push_back(child.clone());
                    }
                }
            }
        }
    }

    /// Ordenamiento topológico usando el algoritmo de Kahn
    pub fn recompute(&mut self) -> Result<Vec<String>, String> {
        let mut in_degree: HashMap<String, usize> = HashMap::new();
        for id in self.nodes.keys() {
            in_degree.insert(id.clone(), 0);
        }

        for children in self.edges.values() {
            for child in children {
                *in_degree.entry(child.clone()).or_insert(0) += 1;
            }
        }

        let mut queue: VecDeque<String> = in_degree
            .iter()
            .filter(|(_, &deg)| deg == 0)
            .map(|(id, _)| id.clone())
            .collect();

        let mut order = Vec::new();
        let mut recomputed_ids = Vec::new();

        while let Some(u) = queue.pop_front() {
            order.push(u.clone());

            if let Some(node) = self.nodes.get_mut(&u) {
                if node.is_dirty {
                    node.is_dirty = false;
                    recomputed_ids.push(u.clone());
                }
            }

            if let Some(neighbors) = self.edges.get(&u) {
                for v in neighbors {
                    if let Some(deg) = in_degree.get_mut(v) {
                        *deg -= 1;
                        if *deg == 0 {
                            queue.push_back(v.clone());
                        }
                    }
                }
            }
        }

        if order.len() != self.nodes.len() {
            return Err("Ciclo de dependencia detectado en el grafo CAD de FreeCAD.".into());
        }

        Ok(recomputed_ids)
    }

    pub fn get_node(&self, id: &str) -> Option<&CadEntityNode> {
        self.nodes.get(id)
    }

    pub fn list_nodes(&self) -> Vec<&CadEntityNode> {
        self.nodes.values().collect()
    }
}

