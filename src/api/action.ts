import { Request, Response } from "express";
import {
  Connection,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
  clusterApiUrl,
  LAMPORTS_PER_SOL,
} from "@solana/web3.js";
import {
  ActionGetResponse,
  ActionPostRequest,
  ActionPostResponse,
  ACTIONS_CORS_HEADERS,
} from "@solana/actions";

// Wallet destino de la Cafetería Cool en Devnet (cámbiala por tu llave pública de pruebas)
const MERCHANT_WALLET = new PublicKey("11111111111111111111111111111111");
// Programa Memo de Solana para dejar el registro de venta legible on-chain
const MEMO_PROGRAM_ID = new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");

const connection = new Connection(clusterApiUrl("devnet"), "confirmed");

export const getQuickSaleAction = (req: Request, res: Response) => {
  const baseHref = `${req.protocol}://${req.get("host")}/api/actions/venta-rapida`;

  const payload: ActionGetResponse = {
    type: "action",
    icon: `${req.protocol}://${req.get("host")}/coffee-icon.svg`,
    title: "Cafetería Cool · Venta Rápida",
    description:
      "Registra una venta rápida directamente en Solana Devnet sin llenar formularios completos.",
    label: "Registrar Venta",
    links: {
      actions: [
        {
          type: "transaction",
          label: "Espresso (0.01 SOL)",
          href: `${baseHref}?producto=Espresso&monto=0.01`,
        },
        {
          type: "transaction",
          label: "Latte (0.02 SOL)",
          href: `${baseHref}?producto=Latte&monto=0.02`,
        },
        {
          type: "transaction",
          label: "Venta personalizada",
          href: `${baseHref}?producto={producto}&monto={monto}`,
          parameters: [
            {
              name: "producto",
              label: "Nombre del producto (ej. Capuchino)",
              required: true,
            },
            {
              name: "monto",
              label: "Monto en SOL (ej. 0.015)",
              required: true,
            },
          ],
        },
      ],
    },
  };

  res.set(ACTIONS_CORS_HEADERS).status(200).json(payload);
};

export const postQuickSaleAction = async (req: Request, res: Response) => {
  try {
    const { account } = req.body as ActionPostRequest;
    const producto = (req.query.producto as string) || "Café del día";
    const montoSol = parseFloat((req.query.monto as string) || "0.01");

    if (!account) {
      return res
        .set(ACTIONS_CORS_HEADERS)
        .status(400)
        .json({ message: "Falta la cuenta (account) del firmante." });
    }

    if (isNaN(montoSol) || montoSol <= 0) {
      return res
        .set(ACTIONS_CORS_HEADERS)
        .status(400)
        .json({ message: "El monto de venta debe ser mayor a 0 SOL." });
    }

    const userPubkey = new PublicKey(account);
    const lamports = Math.round(montoSol * LAMPORTS_PER_SOL);

    // 1. Instrucción de transferencia del cobro
    const transferIx = SystemProgram.transfer({
      fromPubkey: userPubkey,
      toPubkey: MERCHANT_WALLET,
      lamports,
    });

    // 2. Instrucción de registro de venta on-chain (Memo)
    const registroData = JSON.stringify({
      negocio: "Cafeteria Cool",
      producto,
      montoSOL: montoSol,
      fecha: new Date().toISOString(),
    });

    const memoIx = new TransactionInstruction({
      keys: [{ pubkey: userPubkey, isSigner: true, isWritable: true }],
      programId: MEMO_PROGRAM_ID,
      data: Buffer.from(registroData, "utf-8"),
    });

    const { blockhash, lastValidBlockHeight } =
      await connection.getLatestBlockhash("confirmed");

    const transaction = new Transaction({
      feePayer: userPubkey,
      blockhash,
      lastValidBlockHeight,
    }).add(transferIx, memoIx);

    // Se serializa SIN firmar para que la wallet del usuario autorice y firme
    const serializedTx = transaction
      .serialize({ requireAllSignatures: false, verifySignatures: false })
      .toString("base64");

    const response: ActionPostResponse = {
      type: "transaction",
      transaction: serializedTx,
      message: `Venta preparada: ${producto} por ${montoSol} SOL. Firma en tu wallet para confirmar.`,
    };

    return res.set(ACTIONS_CORS_HEADERS).status(200).json(response);
  } catch (error) {
    return res
      .set(ACTIONS_CORS_HEADERS)
      .status(500)
      .json({ message: "Error al construir la transacción de venta." });
  }
};
