//! GENESIS. Deterministic simulation and observation are separate modules.
pub mod analysis;
pub mod config;
pub mod decision;
pub mod facts;
pub mod generations;
pub mod language;
pub mod material;
pub mod memory;
pub mod observer;
pub mod person;
pub mod rng;
pub mod sense;
pub mod social;
pub mod terrain;
pub mod world;

pub mod codec;
pub mod research;
pub mod statistics;
pub mod view;

#[cfg(not(target_arch = "wasm32"))]
pub mod api;
#[cfg(not(target_arch = "wasm32"))]
pub mod benchmark;
#[cfg(target_arch = "wasm32")]
mod browser;
#[cfg(not(target_arch = "wasm32"))]
pub mod engine;
#[cfg(not(target_arch = "wasm32"))]
pub mod experiment;
#[cfg(not(target_arch = "wasm32"))]
pub mod loss;
#[cfg(not(target_arch = "wasm32"))]
pub mod phone;
#[cfg(not(target_arch = "wasm32"))]
pub mod server;
#[cfg(not(target_arch = "wasm32"))]
pub mod storage;
