import { createConfig, http } from 'wagmi';
import { sepolia } from 'wagmi/chains';
import { getDefaultConfig } from 'connectkit';

export const config = createConfig(
  getDefaultConfig({
    appName: 'ChainPledge',
    
    walletConnectProjectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || 'demo',

    chains: [sepolia],
    
    transports: {
      [sepolia.id]: http('https://ethereum-sepolia.publicnode.com'),
    },
  })
);

declare module 'wagmi' {
  interface Register {
    config: typeof config;
  }
}