export const config = {
    rede: import.meta.env.VITE_REDE as string,
    chainId: Number(import.meta.env.VITE_CHAIN_ID),
    rpcUrl: import.meta.env.VITE_RPC_URL as string,
    contrato: import.meta.env.VITE_CONTRATO as string,
};
