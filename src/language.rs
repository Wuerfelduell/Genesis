//! German observer labels. Never imported by the agent model.
use crate::{
    facts::{Event, Fact},
    material::Material,
    person::{Action, Cause, Id, name},
    social::Content,
};
pub fn action(a: Action) -> &'static str {
    use Action::*;
    match a {
        Observe => "Beobachten",
        Explore => "Erkunden",
        Approach => "Annähern",
        Follow => "Folgen",
        Avoid => "Ausweichen",
        TravelWater => "Wasser suchen",
        TravelFood => "Nahrung suchen",
        Drink => "Trinken",
        Harvest => "Ernten",
        Eat => "Essen",
        Rest => "Ruhen",
        Gather => "Sammeln",
        Drop => "Ablegen",
        Split => "Zerteilen",
        Join => "Verbinden",
        Stack => "Stapeln",
        Heat => "Erhitzen",
        Shape => "Formen",
        Work => "Bearbeiten",
        Use => "Werkzeug einsetzen",
        Ask => "Bitten",
        Help => "Helfen",
        Share => "Teilen",
        Give => "Übergeben",
        Take => "Wegnehmen",
        Offer => "Anbieten",
        Exchange => "Tauschen",
        Refuse => "Ablehnen",
        Warn => "Warnen",
        Threaten => "Drohen",
        Defend => "Abwehren",
        Attack => "Angreifen",
        Inform => "Berichten",
        Cooperate => "Gemeinsam ernten",
        Care => "Versorgen",
        Reproduce => "Fortpflanzung",
    }
}
pub fn material(m: Material) -> &'static str {
    match m {
        Material::Wood => "Holz",
        Material::Stone => "Stein",
        Material::Plant => "Pflanzennahrung",
        Material::Composite => "Verbundstück",
    }
}
pub fn cause(c: Cause) -> &'static str {
    match c {
        Cause::Neglect => "fehlende Betreuung",
        Cause::Hunger => "Hunger",
        Cause::Thirst => "Durst",
        Cause::Cold => "Unterkühlung",
        Cause::Heat => "Überhitzung",
        Cause::Exhaustion => "Erschöpfung",
        Cause::Injury => "Verletzung",
        Cause::Age => "Altersgrenze",
        Cause::Frailty => "Entkräftung",
        Cause::ExperimentalLoss => "experimentelle Entnahme",
    }
}
pub fn person(id: Id, seed: u64) -> String {
    format!("{} · #{id}", name(id, seed))
}
pub fn message(c: &Content, n: usize) -> String {
    use crate::memory::Resource;
    let loc = |cell: usize| format!("{} / {}", cell % n, cell / n);
    let res = |r: Resource| match r {
        Resource::Food => "Nahrung",
        Resource::Water => "Wasser",
        Resource::Danger => "Gefahr",
        Resource::Wood => "Holz",
        Resource::Stone => "Stein",
    };
    match *c {
        Content::Location(l) => format!("meldete {} bei {}", res(l.resource), loc(l.cell)),
        Content::Need(r) => format!("bat um {}", res(r)),
        Content::Offer { item, wants } => format!(
            "bot {} #{} gegen {} an",
            material(item.kind),
            item.id,
            material(wants)
        ),
        Content::Danger { cell, .. } => format!("warnte vor einer Gefahr bei {}", loc(cell)),
        Content::Person { about, opinion } => format!(
            "äußerte sich {} über #{about}",
            if opinion > 0. { "positiv" } else { "negativ" }
        ),
        Content::Observation { action: a, cell } => {
            format!("berichtete von „{}“ bei {}", action(a), loc(cell))
        }
        Content::Past {
            action: a, when, ..
        } => format!("erzählte von „{}“ in Stunde {when}", action(a)),
        Content::Intent { action: a, .. } => format!("teilte die Absicht „{}“ mit", action(a)),
        Content::Technique(a) => format!("beschrieb die Tätigkeit „{}“", action(a)),
        Content::Threat => "sprach eine Drohung aus".into(),
        Content::Refusal => "lehnte ab".into(),
    }
}
pub fn describe(e: &Event, seed: u64, n: usize) -> (&'static str, String, Option<String>) {
    let who = person(e.actor, seed);
    let peer = e.other.map(|id| person(id, seed)).unwrap_or_default();
    let mut caveat = None;
    let (kind, text) = match &e.fact {
        Fact::Birth {
            parents,
            generation,
        } => (
            "Geburt",
            format!(
                "{who} wurde geboren. Eltern #{}, #{}. Generation {generation}.",
                parents[0], parents[1]
            ),
        ),
        Fact::Death {
            cause: Cause::ExperimentalLoss,
            ..
        } => (
            "Eingriff",
            format!(
                "Der Versuchsplan entfernte {who} aus dieser Kopie der Welt. Mitgeführte Gegenstände blieben vor Ort."
            ),
        ),
        Fact::Death { cause: c, age, .. } => (
            "Tod",
            format!(
                "{who} starb mit {age:.1} Jahren. Ausschlaggebend im Modell war {}.",
                cause(*c)
            ),
        ),
        Fact::Forgotten { action: a } => (
            "Wissen",
            format!(
                "Bei {who} fiel „{}“ unter die Messschwelle 0,20.",
                action(*a)
            ),
        ),
        Fact::Learned {
            action: a,
            communicated,
            level,
        } => {
            caveat=Some("Der letzte Lernimpuls ist belegt. Eigene Übung oder weitere Quellen können beteiligt gewesen sein.".into());
            (
                "Lernen",
                format!(
                    "{who} erreichte bei „{}“ {level:.2} nach {} von {peer}.",
                    action(*a),
                    if *communicated {
                        "einer Mitteilung"
                    } else {
                        "Beobachtung"
                    }
                ),
            )
        }
        Fact::Message { content, accepted } => {
            caveat = Some("Der Inhalt der Mitteilung wurde nicht auf Wahrheit geprüft.".into());
            (
                "Mitteilung",
                format!(
                    "{who} {}. {peer} {} die Nachricht.",
                    message(content, n),
                    if *accepted { "akzeptierte" } else { "verwarf" }
                ),
            )
        }
        Fact::MaterialChange {
            action: a,
            item,
            effect: _,
            units,
        } => {
            let note = if e.other.is_some() {
                format!(" Zuletzt hatte {peer} dort Material gestapelt.")
            } else {
                String::new()
            };
            let amount = if *units > 0 {
                format!(" Entnahme {units} Einheiten.")
            } else {
                String::new()
            };
            (
                "Material",
                format!(
                    "{who} · {} · {} #{}.{}{}",
                    action(*a),
                    material(item.kind),
                    item.id,
                    amount,
                    note
                ),
            )
        }
        Fact::Followed => (
            "Bewegung",
            format!("{who} näherte sich beim Folgen dem letzten beobachteten Ort von {peer}."),
        ),
        Fact::Interaction {
            action: a,
            sent,
            received,
            amount,
        } => {
            use Action::*;
            let what = |item: &Option<crate::material::Stamp>| {
                item.map(|v| format!("{} #{}", material(v.kind), v.id))
                    .unwrap_or_default()
            };
            match a {
                Exchange => (
                    "Tausch",
                    format!(
                        "{who} gab {} an {peer} und erhielt {}.",
                        what(sent),
                        what(received)
                    ),
                ),
                Give | Share => (
                    "Übergabe",
                    format!("{who} übergab {} an {peer}.", what(sent)),
                ),
                Take if received.is_some() => (
                    "Konflikt",
                    format!("{who} nahm {peer} {} weg.", what(received)),
                ),
                Take => (
                    "Konflikt",
                    format!("{who} versuchte erfolglos, {peer} einen Gegenstand wegzunehmen."),
                ),
                Attack => (
                    "Konflikt",
                    format!("{who} griff {peer} an. Belastung durch den Treffer {amount:.2}."),
                ),
                Defend => (
                    "Abwehr",
                    format!("{who} ging gegenüber {peer} für drei Stunden in Abwehrhaltung."),
                ),
                Help => (
                    "Hilfe",
                    format!("{who} half {peer}. Entlastung {amount:.2}."),
                ),
                Care => (
                    "Betreuung",
                    format!("{who} versorgte {peer}. Abbau von Hunger und Durst {amount:.2}."),
                ),
                Cooperate => (
                    "Kooperation",
                    format!("{who} und {peer} ernteten gemeinsam {amount:.0} Einheiten Nahrung."),
                ),
                Reproduce => (
                    "Nachwuchs",
                    format!("Bei {who} begann nach Kontakt mit {peer} eine Tragzeit."),
                ),
                _ => ("Kontakt", format!("{who} und {peer} · {}.", action(*a))),
            }
        }
    };
    (kind, text, caveat)
}
