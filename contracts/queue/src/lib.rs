#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, symbol_short, Address, Env};

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Admin,
    NextTokenId,
    CurrentServingId,
    UserToken(Address),
}

#[contract]
pub struct QueueContract;

#[contractimpl]
impl QueueContract {
    /// Initialize the contract with an admin
    pub fn initialize(env: Env, admin: Address) {
        if env.storage().instance().has(&DataKey::Admin) {
            panic!("already initialized");
        }
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::NextTokenId, &1u32);
        env.storage().instance().set(&DataKey::CurrentServingId, &1u32);
    }

    /// User joins the queue
    pub fn join_queue(env: Env, user: Address) -> u32 {
        user.require_auth();

        let mut next_token_id: u32 = env
            .storage()
            .instance()
            .get(&DataKey::NextTokenId)
            .unwrap_or(1);

        let token_id = next_token_id;
        
        // Save the user's token
        env.storage().persistent().set(&DataKey::UserToken(user.clone()), &token_id);

        // Increment next token
        next_token_id += 1;
        env.storage().instance().set(&DataKey::NextTokenId, &next_token_id);

        // Emit an event
        env.events().publish(
            (symbol_short!("queue"), symbol_short!("join")),
            (user, token_id),
        );

        token_id
    }

    /// Get user's current token position
    pub fn get_position(env: Env, user: Address) -> u32 {
        env.storage()
            .persistent()
            .get(&DataKey::UserToken(user))
            .unwrap_or(0) // 0 means not in queue
    }

    /// Get current serving token id
    pub fn get_current_serving(env: Env) -> u32 {
        env.storage()
            .instance()
            .get(&DataKey::CurrentServingId)
            .unwrap_or(1)
    }

    /// Admin calls next patient
    pub fn call_next(env: Env, admin: Address) {
        admin.require_auth();
        
        let stored_admin: Address = env.storage().instance().get(&DataKey::Admin).unwrap();
        if admin != stored_admin {
            panic!("unauthorized");
        }

        let mut current_serving_id: u32 = env
            .storage()
            .instance()
            .get(&DataKey::CurrentServingId)
            .unwrap_or(1);

        let next_token_id: u32 = env
            .storage()
            .instance()
            .get(&DataKey::NextTokenId)
            .unwrap_or(1);

        if current_serving_id >= next_token_id {
            panic!("queue is empty");
        }

        current_serving_id += 1;
        env.storage().instance().set(&DataKey::CurrentServingId, &current_serving_id);

        // Emit an event
        env.events().publish(
            (symbol_short!("queue"), symbol_short!("next")),
            current_serving_id,
        );
    }

    /// Admin resets the queue daily
    pub fn reset_queue(env: Env, admin: Address) {
        admin.require_auth();
        let stored_admin: Address = env.storage().instance().get(&DataKey::Admin).unwrap();
        if admin != stored_admin {
            panic!("unauthorized");
        }

        env.storage().instance().set(&DataKey::NextTokenId, &1u32);
        env.storage().instance().set(&DataKey::CurrentServingId, &1u32);

        // Emit an event
        env.events().publish(
            (symbol_short!("queue"), symbol_short!("reset")),
            (),
        );
    }

    /// Admin removes a specific token (e.g. they left or skipped)
    pub fn remove_from_queue(env: Env, admin: Address, token_id: u32) {
        admin.require_auth();
        let stored_admin: Address = env.storage().instance().get(&DataKey::Admin).unwrap();
        if admin != stored_admin {
            panic!("unauthorized");
        }

        // Emit an event
        env.events().publish(
            (symbol_short!("queue"), symbol_short!("remove")),
            token_id,
        );
    }
}
mod test;
