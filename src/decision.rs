use crate::{
    config::{Calendar, Config},
    person::{Action, Id, Person},
    rng::Rng,
    sense::View,
    terrain::{Cell, DIRS, distance, offset, xy},
};
use serde::{Deserialize, Serialize};
#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
pub enum Goal {
    Water,
    Food,
    Energy,
    Warmth,
    Explore,
    Safety,
    Contact,
    Support,
    Material,
    Experiment,
    Offspring,
}
#[derive(Clone, Copy, Debug, Serialize, Deserialize)]
pub struct Choice {
    pub action: Action,
    pub goal: Goal,
    pub at: Option<Cell>,
    pub with: Option<Id>,
    pub need: f32,
    pub learned: f32,
    pub cost: f32,
    pub variation: f32,
    pub score: f32,
}
impl Choice {
    pub fn new(action: Action, goal: Goal, need: f32, cost: f32) -> Self {
        Self {
            action,
            goal,
            at: None,
            with: None,
            need,
            learned: 0.,
            cost,
            variation: 0.,
            score: 0.,
        }
    }
    pub fn to(mut self, at: Cell) -> Self {
        self.at = Some(at);
        self
    }
    pub fn person(mut self, id: Id) -> Self {
        self.with = Some(id);
        self
    }
    pub fn movement(&self) -> bool {
        matches!(
            self.action,
            Action::TravelFood
                | Action::TravelWater
                | Action::Follow
                | Action::Explore
                | Action::Avoid
                | Action::Approach
        )
    }
}
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Decision {
    pub tick: u64,
    pub choice: Choice,
    pub considered: usize,
    pub alternatives: Vec<Choice>,
    pub success: bool,
    pub reward: f32,
}
pub fn decide(
    p: &Person,
    view: &View,
    cal: &Calendar,
    c: &Config,
    rng: &mut Rng,
    options: &mut Vec<Choice>,
) -> Decision {
    let b = &p.body;
    let g = &p.genome;
    let cell = view.fields[0];
    options.clear();
    let horizon = (c.planning as f32 / 24.).min(1.) * g.patience;
    let thirst = b.thirst + 0.14 * horizon;
    let hunger = b.hunger + 0.1 * horizon;
    let fatigue = 1. - b.energy;
    let urgency = thirst.max(hunger).max(fatigue);
    let exploration = (0.11 + 0.19 * g.curiosity + 0.15 * g.autonomy + 0.10 * g.risk)
        * (1. - 0.45 * urgency.min(1.));
    options.push(Choice::new(
        Action::Rest,
        Goal::Energy,
        fatigue.powi(2) * 2.1 + (1. - cal.light) * 0.07 + 0.17 * b.injury,
        0.01,
    ));
    options.push(Choice::new(
        Action::Observe,
        Goal::Explore,
        0.04 + g.uncertainty * 0.17 + g.curiosity * 0.13,
        0.015,
    ));
    let heading = if rng.chance(0.25 + g.impulse * 0.23) {
        rng.index(8)
    } else {
        p.heading
    };
    let (dx, dy) = DIRS[heading];
    let explore = offset(p.position, c.size, dx * 3, dy * 3).unwrap_or(p.position);
    options.push(Choice::new(Action::Explore, Goal::Explore, exploration, 0.035).to(explore));
    if let Some(&(q, signal)) = view.sounds.first() {
        let danger = matches!(signal, Action::Threaten | Action::Attack | Action::Defend);
        let action = if danger {
            Action::Avoid
        } else {
            Action::Approach
        };
        options.push(
            Choice::new(
                action,
                if danger { Goal::Safety } else { Goal::Contact },
                if danger {
                    0.65 + 0.37 * (1. - g.risk)
                } else {
                    0.11 + 0.28 * g.curiosity
                },
                0.05,
            )
            .to(q),
        );
    }
    if cell.water {
        options.push(Choice::new(
            Action::Drink,
            Goal::Water,
            thirst * 1.52,
            0.045,
        ));
    }
    if p.food() > 0 {
        options.push(Choice::new(Action::Eat, Goal::Food, hunger * 1.55, 0.08));
    }
    if cell.food >= 8 && p.food() < 4 {
        let scarcity = 1. / (1. + p.food() as f32 * 2.);
        let need = (0.13 + 1.41 * hunger + 0.31 * horizon) * scarcity;
        options.push(Choice::new(Action::Harvest, Goal::Food, need, 0.06));
    }
    if !cell.water || (cell.food < 8 && p.food() == 0) {
        for water in [true, false] {
            if (water && cell.water) || (!water && (cell.food >= 8 || p.food() > 0)) {
                continue;
            }
            if let Some(t) = view
                .fields
                .iter()
                .filter(|t| if water { t.water } else { t.food >= 8 })
                .min_by_key(|t| distance(p.position, t.cell, c.size))
            {
                let dist = distance(p.position, t.cell, c.size) as f32;
                options.push(
                    Choice::new(
                        if water {
                            Action::TravelWater
                        } else {
                            Action::TravelFood
                        },
                        if water { Goal::Water } else { Goal::Food },
                        if water { 1.45 * thirst } else { 1.4 * hunger },
                        0.016 * dist + 0.015,
                    )
                    .to(t.cell),
                );
            }
        }
    }
    if (cell.temperature - 20.).abs() > 15.
        && let Some(t) = view.fields.iter().filter(|f| f.passable).min_by(|a, b| {
            (a.temperature - 20.)
                .abs()
                .total_cmp(&(b.temperature - 20.).abs())
        })
        && t.cell != p.position
    {
        options.push(
            Choice::new(
                Action::Explore,
                Goal::Warmth,
                (b.temperature - 37.).abs() * 0.22,
                0.04,
            )
            .to(t.cell),
        );
    }
    crate::material::options(p, view, options);
    crate::social::options(p, view, cal, c, options);
    crate::memory::remembered(p, view, c, options);
    crate::generations::options(p, view, cal.tick, c, options);
    let noise = 0.07 + g.impulse * 0.20 + 0.10 * g.uncertainty;
    for o in options.iter_mut() {
        if let Some(s) = p.memory.skill(o.action) {
            o.learned =
                (s.expected * 0.32 + s.level * 0.05).clamp(-0.25, 0.22) * o.need.clamp(0.25, 1.);
        }
        o.variation = rng.range(-noise, noise);
        o.score = o.need + o.learned - o.cost * (1. + 0.5 * g.loss) + o.variation;
    }
    // Keep only the best four. Strict comparisons preserve the previous stable tie order.
    let mut ranked = [0usize; 4];
    for i in 1..options.len() {
        let mut slot = i.min(4);
        while slot > 0
            && options[i]
                .score
                .total_cmp(&options[ranked[slot - 1]].score)
                .is_gt()
        {
            if slot < 4 {
                ranked[slot] = ranked[slot - 1];
            }
            slot -= 1;
        }
        if slot < 4 {
            ranked[slot] = i;
        }
    }
    Decision {
        tick: cal.tick,
        choice: options[ranked[0]],
        considered: options.len(),
        alternatives: ranked[1..options.len().min(4)]
            .iter()
            .map(|&i| options[i])
            .collect(),
        success: false,
        reward: 0.,
    }
}

/// One receding-horizon step through perceived neighbors. No ground-truth path oracle.
pub fn route(p: &Person, o: &Choice, view: &View, c: &Config, rng: &mut Rng) -> Option<Cell> {
    let target = o.at?;
    let away = o.action == Action::Avoid;
    let mut best = None;
    let mut best_score = f32::NEG_INFINITY;
    let (tx, ty) = xy(target, c.size);
    for f in view
        .fields
        .iter()
        .filter(|f| f.passable && distance(f.cell, p.position, c.size) == 1)
    {
        let (x, y) = xy(f.cell, c.size);
        let d = ((tx - x).pow(2) + (ty - y).pow(2)) as f32;
        let mut score = if away { d.sqrt() } else { -d.sqrt() };
        if f.cell == p.previous {
            score -= 0.5;
        }
        score += rng.range(-0.15, 0.15);
        if score > best_score {
            best = Some(f.cell);
            best_score = score;
        }
    }
    best.or_else(|| {
        // Blind exploration still allows a step by touch; collision is resolved on execution.
        let (dx, dy) = DIRS[rng.index(8)];
        offset(p.position, c.size, dx, dy)
    })
}
pub fn heading(from: Cell, to: Cell, n: usize) -> usize {
    let (ax, ay) = xy(from, n);
    let (bx, by) = xy(to, n);
    DIRS.iter()
        .position(|&(dx, dy)| dx == bx - ax && dy == by - ay)
        .unwrap_or(0)
}
