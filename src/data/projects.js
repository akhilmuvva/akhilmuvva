// Every card in the vault comes from this list, in this order.
// tone: two colours for the card art, dark to light.
// glyph: one of escrow | shield | ballot | key | scan | gauge | graph 

export const projects = [
  {
    slug: 'polylance',
    tone: ['#ff5a1f', '#ffb36b'],
    name: 'PolyLance',
    glyph: 'escrow',
    year: '2026',
    summary: 'A freelance protocol where escrow, disputes and reputation live on-chain.',
    brief: {
      problem: 'Freelancers get paid late or not at all, and clients have no neutral record of finished work.',
      unique: 'Escrow earns yield while work is in progress, the finished job is minted as a soulbound token the freelancer keeps, and disputes go to Kleros arbitration instead of an admin.',
    },
    role: 'Founder, lead architect',
    stack: ['Solidity', 'Hardhat', 'Polygon', 'Aave V3', 'Kleros', 'Biconomy'],
    body: [
      'The client funds an escrow, the freelancer delivers milestones, and the record of the finished work stays with the freelancer as a token no platform can take away.',
      'I designed the protocol and wrote its contracts: escrow, reputation, soulbound proof of work, governance and a gasless forwarder. Idle escrow earns yield on Aave and Compound while the work happens, and disagreements go to Kleros arbitration instead of an admin.',
    ],
    facts: [
      { v: '75%', k: 'of escrow yield is paid to the freelancer' },
      { v: 'ERC-5192', k: 'soulbound token minted for every finished job' },
      { v: '0', k: 'disputes on the first verified job settled on Polygon' },
      { v: 'EIP-2771', k: 'gasless transactions with social login' },
    ],
    links: [
      { t: 'polylance.codes', u: 'https://polylance.codes' },
      { t: 'Contracts', u: 'https://github.com/akhilmuvva/polygon-freelance-marketplace' },
    ],
  },
  {
    slug: 'dezk',
    tone: ['#22307a', '#6b7fd7'],
    name: 'deZK.id',
    glyph: 'shield',
    year: '2026',
    summary: 'A trust score for any wallet, signed so other protocols can verify it.',
    brief: {
      problem: 'Protocols have no fast, checkable way to decide whether a wallet is safe to interact with.',
      unique: 'One endpoint returns ALLOW, WARN, DELAY or BLOCK with a signed proof Polygon contracts can verify, and an on-chain model explains each score in plain English.',
    },
    role: 'Backend and protocol engineer, Petition.io',
    stack: ['Rust', 'Internet Computer', 'Candid', 'Threshold ECDSA', 'EIP-712'],
    body: [
      'Protocols call one endpoint and get back ALLOW, WARN, DELAY or BLOCK, with a signed proof that Polygon contracts can check.',
      'I built it as seven Rust canisters on ICP mainnet: sanctions, security signals, a deterministic risk engine, threshold-ECDSA attestations, a reputation aggregator over fifteen credential issuers, and an on-chain Llama model that explains each score in plain English.',
    ],
    facts: [
      { v: '7', k: 'Rust canisters live on ICP mainnet' },
      { v: '15', k: 'credential issuers, Gitcoin Passport to ENS' },
      { v: '180+', k: 'unit, integration and property tests' },
    ],
    links: [{ t: 'Live dashboard', u: 'https://dezk-id.vercel.app' }],
  },
  {
    slug: 'zk-voting',
    tone: ['#5a2450', '#d45d79'],
    name: 'ZK Voting',
    glyph: 'ballot',
    year: '2026',
    summary: 'An election on the Internet Computer where no single ballot is ever opened.',
    brief: {
      problem: 'Online voting asks you to trust that the tally is honest and that someone is not reading the ballots.',
      unique: 'Votes are tallied while still encrypted, so the result is public and no individual ballot is ever opened, with threshold custody so no single trustee can decrypt.',
    },
    role: 'Solo',
    stack: ['Rust', 'ICP', 'BN254', 'ElGamal', 'Internet Identity'],
    body: [
      'Votes are encrypted with homomorphic ElGamal on the BN254 curve and tallied while still encrypted, so the result is public and every individual vote stays sealed.',
      'Per-voter nullifiers stop double voting, Chaum-Pedersen proofs show the decryption is honest, and threshold custody means no single trustee can open the box. A second build runs as a web app on Axum and React with WebAssembly.',
    ],
    facts: [
      { v: '0', k: 'individual ballots ever decrypted' },
      { v: 'BN254', k: 'curve under the homomorphic tally' },
      { v: 'n-of-m', k: 'trustees needed to decrypt the result' },
    ],
    links: [
      { t: 'ICP build', u: 'https://github.com/akhilmuvva/Blockchain-based-secure-voting-system' },
      { t: 'Web build', u: 'https://github.com/akhilmuvva/voting-system' },
    ],
  },
  {
    slug: 'zk-resume',
    tone: ['#16504c', '#5fb3a1'],
    name: 'ZK Resume',
    glyph: 'key',
    year: '2026',
    summary: 'Prove you meet a requirement without handing over the document behind it.',
    brief: {
      problem: 'Proving one qualification, like a GPA threshold, currently means sending the whole transcript.',
      unique: 'The claim is proven with a zero-knowledge proof and recorded through EAS, so the employer gets a yes or no and nothing else.',
    },
    role: 'Solo',
    stack: ['ZK-SNARKs', 'Circom', 'EAS', 'TypeScript'],
    body: [
      'If a role only needs to know your GPA is above 3.5, you should not have to send your whole transcript.',
      'ZK Resume proves the claim with a zero-knowledge proof and records it through the Ethereum Attestation Service. The employer gets a yes, and nothing else.',
    ],
    facts: [
      { v: '> 3.5', k: 'GPA proved without revealing the grade' },
      { v: 'EAS', k: 'attestations anyone can verify' },
    ],
    links: [{ t: 'Source', u: 'https://github.com/akhilmuvva/zk-resume-protocol' }],
  },
  {
    slug: 'auditx',
    tone: ['#2f2735', '#8a6f7f'],
    name: 'AuditX',
    glyph: 'scan',
    year: '2026',
    summary: 'Automated smart-contract security scanning for the PolyLance ecosystem.',
    brief: {
      problem: 'Smart-contract bugs like reentrancy and broken access control drain protocols after launch.',
      unique: 'It is a scanner built for the PolyLance ecosystem, and its findings are tracked in the open rather than hidden in a private report.',
    },
    role: 'Contributor',
    stack: ['Rust', 'Solidity', 'Static analysis'],
    body: [
      'AuditX scans Solidity contracts for the mistakes that drain protocols: reentrancy, broken access control, unchecked calls.',
      'I worked on the specification for its rewrite in Rust as a Cargo workspace, and apply the same discipline on PolyLance, where Slither and Mythril findings are tracked in the open.',
    ],
    facts: [
      { v: 'Rust', k: 'rewrite planned as a Cargo workspace' },
      { v: 'Open', k: 'findings tracked publicly on PolyLance' },
    ],
    links: [{ t: 'Source', u: 'https://github.com/jhansikupireddy-lang/auditX' }],
  },
  {
    slug: 'nt14',
    tone: ['#1d2a44', '#5b7aa6'],
    name: 'NT14',
    glyph: 'gauge',
    year: '2026',
    summary: 'An API gateway that limits, bans and shows you every request live.',
    brief: {
      problem: 'A single API key that floods the server can take a service down, and most limiters are blind to who is doing it.',
      unique: 'Two limiting algorithms work together: a token bucket absorbs bursts and a sliding window enforces a hard cap, and an Android app shows every request live.',
    },
    role: 'Solo',
    stack: ['Kotlin', 'Ktor', 'PostgreSQL', 'WebSockets', 'Android'],
    body: [
      'A token bucket absorbs bursts while a sliding window enforces a hard cap per minute. Clients that flood or probe are banned automatically.',
      'An Android app streams every request, every 429 and live latency charts over WebSockets, with rule changes locked to a verified admin.',
    ],
    facts: [
      { v: '2', k: 'limiting algorithms working together' },
      { v: 'Live', k: 'Android dashboard over WebSockets' },
    ],
    links: [{ t: 'Source', u: 'https://github.com/akhilmuvva/api-rate-limiter' }],
  },
  {
    slug: 'fraud-agent',
    tone: ['#4b2a17', '#c27a45'],
    name: 'Fraud Agent',
    glyph: 'graph',
    year: '2026',
    summary: 'An AI agent that investigates fraud the way a senior analyst would.',
    brief: {
      problem: 'Fraud scores flag transactions without explaining why, so analysts re-investigate from scratch.',
      unique: 'The agent walks the transaction graph for shared devices and card rings, asks for step-up authentication when evidence is thin, and drafts the report.',
    },
    role: 'Team, TigerGraph × Hacker House Goa',
    stack: ['Python', 'TigerGraph', 'LangGraph', 'GSQL'],
    body: [
      'Instead of trusting a risk score, the agent walks the transaction graph: shared devices, multi-card rings, billing regions that do not add up.',
      'It pulls past cases and policy through GraphRAG, asks for step-up authentication when evidence is thin, and drafts the Suspicious Activity Report.',
    ],
    facts: [
      { v: '20/20', k: 'benchmark cases completed' },
      { v: '5', k: 'specialised graph queries' },
    ],
    links: [{ t: 'Source', u: 'https://github.com/akhilmuvva/Agentic-Fraud-Investigation' }],
  },
]
