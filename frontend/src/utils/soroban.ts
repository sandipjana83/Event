import {
  rpc,
  TransactionBuilder,
  Networks,
  Address,
  Contract,
  nativeToScVal,
  scValToNative,
  Transaction,
  Account,
  Keypair
} from '@stellar/stellar-sdk';
import { signTransaction, isConnected, requestAccess, getAddress } from '@stellar/freighter-api';

const CONTRACT_ID = process.env.NEXT_PUBLIC_CONTRACT_ID!;
const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL!;
const NETWORK_PASSPHRASE = process.env.NEXT_PUBLIC_NETWORK_PASSPHRASE!;

const server = new rpc.Server(RPC_URL);
const contract = new Contract(CONTRACT_ID);

export async function checkWallet(): Promise<string | null> {
  try {
    const connected = await isConnected();
    if (connected.isConnected) {
      const { address } = await getAddress();
      return address || null;
    }
  } catch (e) {
    console.error("Error checking wallet connection:", e);
  }
  return null;
}

export async function connectWallet(): Promise<string | null> {
  try {
    const { address } = await requestAccess();
    return address || null;
  } catch (e) {
    console.error("Error connecting wallet:", e);
  }
  return null;
}

export async function getCurrentServing(): Promise<number> {
  try {
    const tx = new TransactionBuilder(new Account(Keypair.random().publicKey(), "0"), {
      fee: "100",
      networkPassphrase: NETWORK_PASSPHRASE,
    })
      .addOperation(contract.call("get_current_serving"))
      .setTimeout(30)
      .build();

    const sim = await server.simulateTransaction(tx);
    if (rpc.Api.isSimulationSuccess(sim) && sim.result?.retval) {
      return scValToNative(sim.result.retval) as number;
    }
  } catch (e) {
    console.error("getCurrentServing Error:", e);
  }
  return 1;
}

export async function getPosition(user: string): Promise<number> {
  try {
    const tx = new TransactionBuilder(new Account(user, "0"), {
      fee: "100",
      networkPassphrase: NETWORK_PASSPHRASE,
    })
      .addOperation(contract.call("get_position", new Address(user).toScVal()))
      .setTimeout(30)
      .build();

    const sim = await server.simulateTransaction(tx);
    if (rpc.Api.isSimulationSuccess(sim) && sim.result?.retval) {
      return scValToNative(sim.result.retval) as number;
    }
  } catch (e) {
    console.error("getPosition Error:", e);
  }
  return 0;
}

export async function joinQueue(user: string): Promise<number | null> {
  try {
    let account = await server.getAccount(user).catch(() => null);
    if (!account) {
      console.error("Account not found. Ensure it is funded on testnet.");
      return null;
    }

    const tx = new TransactionBuilder(account, {
      fee: "1000",
      networkPassphrase: NETWORK_PASSPHRASE,
    })
      .addOperation(contract.call("join_queue", new Address(user).toScVal()))
      .setTimeout(30)
      .build();

    const sim = await server.simulateTransaction(tx);
    if (!rpc.Api.isSimulationSuccess(sim)) {
      console.error("Simulation failed", sim);
      return null;
    }

    const preparedTx = await server.prepareTransaction(tx);
    
    // Convert tx to XDR string for Freighter
    const { signedTxXdr, error } = await signTransaction(preparedTx.toXDR(), {
      networkPassphrase: NETWORK_PASSPHRASE
    });
    
    if (error || !signedTxXdr) {
      console.error("Failed to sign transaction:", error);
      return null;
    }
    
    // Parse back
    const signedTx = TransactionBuilder.fromXDR(signedTxXdr, NETWORK_PASSPHRASE) as Transaction;
    
    const sendResponse = await server.sendTransaction(signedTx);
    if (sendResponse.status === "PENDING") {
      const txResult = await awaitTransaction(sendResponse.hash);
      if (txResult.status === "SUCCESS") {
         // get the return value
         if (txResult.returnValue) {
           return scValToNative(txResult.returnValue) as number;
         }
      }
    }
  } catch (e) {
    console.error("joinQueue Error:", e);
  }
  return null;
}

async function awaitTransaction(hash: string): Promise<rpc.Api.GetTransactionResponse> {
  let status: string = "PENDING";
  let response: any;
  
  while (status === "PENDING") {
    await new Promise(resolve => setTimeout(resolve, 2000));
    response = await server.getTransaction(hash);
    status = response.status;
  }
  return response;
}
