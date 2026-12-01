import React, { useEffect, useState } from "react";
import { Connection, Transaction, clusterApiUrl } from "@solana/web3.js";

interface ActionMetadata {
  icon: string;
  title: string;
  description: string;
  links: {
    actions: Array<{
      label: string;
      href: string;
      parameters?: Array<{ name: string; label: string }>;
    }>;
  };
}

interface SaleRecord {
  producto: string;
  monto: string;
  signature: string;
  timestamp: string;
}

export const QuickSaleBlink: React.FC = () => {
  const [metadata, setMetadata] = useState<ActionMetadata | null>(null);
  const [walletAddress, setWalletAddress] = useState<string>("");
  const [producto, setProducto] = useState<string>("Capuchino");
  const [monto, setMonto] = useState<string>("0.015");
  const [loading, setLoading] = useState<boolean>(false);
  const [history, setHistory] = useState<SaleRecord[]>([]);

  const connection = new Connection(clusterApiUrl("devnet"), "confirmed");

  useEffect(() => {
    fetch("/api/actions/venta-rapida")
      .then((res) => res.json())
      .then((data) => setMetadata(data))
      .catch(console.error);
  }, []);

  const connectWallet = async () => {
    const provider = (window as any).solflare || (window as any).solana;
    if (!provider) {
      alert("Instala la extensión de Solflare o Phantom en modo Devnet.");
      return;
    }
    const resp = await provider.connect();
    setWalletAddress(resp.publicKey.toString());
  };

  const executeAction = async (href: string, itemLabel: string, itemMonto: string) => {
    if (!walletAddress) {
      alert("Conecta tu wallet primero.");
      return;
    }

    try {
      setLoading(true);
      const resolvedHref = href
        .replace("{producto}", encodeURIComponent(producto))
        .replace("{monto}", encodeURIComponent(monto));

      // 1. POST: obtener la transacción preparada sin firmar
      const postRes = await fetch(resolvedHref, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ account: walletAddress }),
      });

      const postData = await postRes.json();
      if (!postRes.ok) throw new Error(postData.message);

      // 2. Deserializar y firmar en la wallet conectada
      const txBuffer = Buffer.from(postData.transaction, "base64");
      const transaction = Transaction.from(txBuffer);

      const provider = (window as any).solflare || (window as any).solana;
      const { signature } = await provider.signAndSendTransaction(transaction);

      // 3. Confirmar en Devnet y actualizar historial
      await connection.confirmTransaction(signature, "confirmed");

      setHistory((prev) => [
        {
          producto: itemLabel,
          monto: itemMonto,
          signature,
          timestamp: new Date().toLocaleTimeString(),
        },
        ...prev,
      ]);
    } catch (err: any) {
      alert(`Error en la venta rápida: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (!metadata) return <p>Cargando tarjeta Solana Action...</p>;

  return (
    <div
      style={{
        maxWidth: 440,
        margin: "2rem auto",
        padding: "1.5rem",
        borderRadius: 16,
        background: "#18181b",
        color: "#fff",
        border: "1px solid #27272a",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        <span style={{ fontSize: 12, color: "#14F195", fontWeight: 600 }}>
          SOLANA BLINK · DEVNET
        </span>
        <button
          onClick={connectWallet}
          style={{
            padding: "6px 12px",
            borderRadius: 8,
            background: "#9945FF",
            color: "#fff",
            border: "none",
            cursor: "pointer",
          }}
        >
          {walletAddress
            ? `${walletAddress.slice(0, 4)}...${walletAddress.slice(-4)}`
            : "Conectar Solflare"}
        </button>
      </div>

      <img
        src={metadata.icon}
        alt="Cafetería Cool"
        style={{ width: 64, height: 64, marginBottom: 12 }}
      />
      <h2 style={{ margin: "0 0 8px 0" }}>{metadata.title}</h2>
      <p style={{ fontSize: 14, color: "#a1a1aa", marginBottom: 20 }}>
        {metadata.description}
      </p>

      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button
          disabled={loading}
          onClick={() =>
            executeAction(
              "/api/actions/venta-rapida?producto=Espresso&monto=0.01",
              "Espresso",
              "0.01"
            )
          }
          style={{
            flex: 1,
            padding: "10px",
            borderRadius: 8,
            background: "#27272a",
            color: "#fff",
            border: "1px solid #3f3f46",
            cursor: "pointer",
          }}
        >
          Espresso (0.01 SOL)
        </button>
        <button
          disabled={loading}
          onClick={() =>
            executeAction(
              "/api/actions/venta-rapida?producto=Latte&monto=0.02",
              "Latte",
              "0.02"
            )
          }
          style={{
            flex: 1,
            padding: "10px",
            borderRadius: 8,
            background: "#27272a",
            color: "#fff",
            border: "1px solid #3f3f46",
            cursor: "pointer",
          }}
        >
          Latte (0.02 SOL)
        </button>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
        <input
          value={producto}
          onChange={(e) => setProducto(e.target.value)}
          placeholder="Producto"
          style={{
            padding: 10,
            borderRadius: 8,
            background: "#09090b",
            border: "1px solid #27272a",
            color: "#fff",
          }}
        />
        <input
          value={monto}
          onChange={(e) => setMonto(e.target.value)}
          placeholder="Monto en SOL"
          style={{
            padding: 10,
            borderRadius: 8,
            background: "#09090b",
            border: "1px solid #27272a",
            color: "#fff",
          }}
        />
        <button
          disabled={loading}
          onClick={() =>
            executeAction(
              "/api/actions/venta-rapida?producto={producto}&monto={monto}",
              producto,
              monto
            )
          }
          style={{
            padding: "12px",
            borderRadius: 8,
            background: "#14F195",
            color: "#09090b",
            fontWeight: 700,
            border: "none",
            cursor: "pointer",
          }}
        >
          {loading ? "Firmando en Wallet..." : "Registrar Venta Personalizada"}
        </button>
      </div>

      {history.length > 0 && (
        <div style={{ borderTop: "1px solid #27272a", paddingTop: 12 }}>
          <h4 style={{ margin: "0 0 8px 0", fontSize: 13 }}>
            Historial de Ventas Confirmadas
          </h4>
          {history.map((item, idx) => (
            <div
              key={idx}
              style={{
                fontSize: 12,
                marginBottom: 8,
                padding: 8,
                background: "#09090b",
                borderRadius: 8,
              }}
            >
              <div>
                <strong>{item.producto}</strong> — {item.monto} SOL ({item.timestamp})
              </div>
              <a
                href={`https://explorer.solana.com/tx/${item.signature}?cluster=devnet`}
                target="_blank"
                rel="noreferrer"
                style={{ color: "#14F195" }}
              >
                Ver transacción en Explorer ↗
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
