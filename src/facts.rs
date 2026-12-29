//! Ephemeral output. Only selected facts are retained by the external observer.
use crate::{
    person::{Action, Cause, Id},
    terrain::Cell,
};
use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
pub enum Fact {
    Birth {
        parents: [Id; 2],
        generation: u32,
    },
    MaterialChange {
        action: Action,
        item: crate::material::Stamp,
        effect: f32,
        units: u8,
    },
    Message {
        content: crate::social::Content,
        accepted: bool,
    },
    Interaction {
        action: Action,
        sent: Option<crate::material::Stamp>,
        received: Option<crate::material::Stamp>,
        amount: f32,
    },
    Followed,
    Learned {
        action: Action,
        communicated: bool,
        level: f32,
    },
    Forgotten {
        action: Action,
    },
    Death {
        cause: Cause,
        skills: Vec<Action>,
        body: crate::person::Body,
        age: f32,
        generation: u32,
    },
}
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Event {
    pub tick: u64,
    pub cell: Cell,
    pub actor: Id,
    pub other: Option<Id>,
    pub fact: Fact,
}
#[derive(Clone, Debug, Serialize)]
pub struct Activity {
    pub actor: Id,
    pub from: Cell,
    pub to: Cell,
    pub action: Action,
    pub success: bool,
    pub amount: u8,
}
#[derive(Default)]
pub struct Trace {
    pub events: Vec<Event>,
    pub actions: Vec<Activity>,
}
impl Trace {
    pub fn clear(&mut self) {
        self.events.clear();
        self.actions.clear();
    }
    pub fn record(&mut self, tick: u64, cell: Cell, actor: Id, other: Option<Id>, fact: Fact) {
        self.events.push(Event {
            tick,
            cell,
            actor,
            other,
            fact,
        });
    }
}
