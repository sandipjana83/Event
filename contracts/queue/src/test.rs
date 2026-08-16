#![cfg(test)]
extern crate std;

use super::*;
use soroban_sdk::{testutils::Address as _, Address, Env};

#[test]
fn test() {
    let env = Env::default();
    env.mock_all_auths();

    let contract_id = env.register_contract(None, QueueContract);
    let client = QueueContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    let user1 = Address::generate(&env);
    let user2 = Address::generate(&env);

    client.initialize(&admin);

    assert_eq!(client.get_current_serving(), 1);

    let pos1 = client.join_queue(&user1);
    assert_eq!(pos1, 1);
    assert_eq!(client.get_position(&user1), 1);

    let pos2 = client.join_queue(&user2);
    assert_eq!(pos2, 2);
    assert_eq!(client.get_position(&user2), 2);

    client.call_next(&admin);
    assert_eq!(client.get_current_serving(), 2);

    client.reset_queue(&admin);
    assert_eq!(client.get_current_serving(), 1);
    
    // User1 gets a new token in the new day
    let pos3 = client.join_queue(&user1);
    assert_eq!(pos3, 1);
}
