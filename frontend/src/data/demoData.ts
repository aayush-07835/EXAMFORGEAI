import type {
  ActivityItem,
  DifficultyLevel,
  GenerateQuestionConfig,
  Question,
  QuestionBank,
  SingleQuestionFormat,
  UsageDataPoint,
  User,
  UserPreferences,
} from '../types';

export const DEMO_STUDENT_USER: User = {
  id: 'usr_demo_01',
  fullName: 'Aarav Kulkarni',
  email: 'aarav.kulkarni@university.edu',
  institution: 'Department of Computer Science & Engineering',
  targetExam: 'Semester Finals & GATE Prep',
  memberSince: '2026-08-14T09:30:00Z',
  planName: 'Academic Standard (Demo)',
  credits: 240,
  isNewAccount: false,
};

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  practiceReminders: true,
  weeklySummary: true,
  lowCreditAlerts: true,
  reducedMotion: false,
  compactDensity: false,
};

export const DEMO_USAGE_WEEKLY: UsageDataPoint[] = [
  { label: 'Mon', questionsGenerated: 12, questionsPracticed: 10 },
  { label: 'Tue', questionsGenerated: 8, questionsPracticed: 14 },
  { label: 'Wed', questionsGenerated: 18, questionsPracticed: 12 },
  { label: 'Thu', questionsGenerated: 6, questionsPracticed: 16 },
  { label: 'Fri', questionsGenerated: 22, questionsPracticed: 19 },
  { label: 'Sat', questionsGenerated: 15, questionsPracticed: 24 },
  { label: 'Sun', questionsGenerated: 10, questionsPracticed: 15 },
];

export const DEMO_USAGE_MONTHLY: UsageDataPoint[] = [
  { label: 'Week 1', questionsGenerated: 32, questionsPracticed: 28 },
  { label: 'Week 2', questionsGenerated: 48, questionsPracticed: 42 },
  { label: 'Week 3', questionsGenerated: 38, questionsPracticed: 51 },
  { label: 'Week 4', questionsGenerated: 64, questionsPracticed: 58 },
];

export const DEMO_ACTIVITIES: ActivityItem[] = [
  {
    id: 'act_01',
    type: 'practiced',
    title: 'Completed practice session',
    detail: 'Organic Chemistry: Stereochemistry · Scored 88% (7/8)',
    timestamp: '2026-11-24T17:40:00Z',
  },
  {
    id: 'act_02',
    type: 'generated',
    title: 'Generated question bank',
    detail: 'Computer Architecture: Pipelining & Hazards · 8 Questions',
    timestamp: '2026-11-23T14:15:00Z',
  },
  {
    id: 'act_03',
    type: 'practiced',
    title: 'Completed practice session',
    detail: 'Molecular Cell Biology: Signal Transduction · Scored 83% (5/6)',
    timestamp: '2026-11-21T19:05:00Z',
  },
  {
    id: 'act_04',
    type: 'credits',
    title: 'Monthly academic credits refreshed',
    detail: 'Added 250 study credits to workspace balance',
    timestamp: '2026-11-18T08:00:00Z',
  },
];

export const DEMO_QUESTION_BANKS: QuestionBank[] = [
  {
    id: 'bank_arch_01',
    title: 'Pipelining & Hazard Resolution',
    subject: 'Computer Architecture',
    topic: '5-Stage RISC Pipeline & Forwarding',
    sourceFileName: 'CS301_Pipelining_Notes.pdf',
    sourceFileType: 'PDF',
    questionType: 'mixed',
    difficulty: 'medium',
    questionCount: 8,
    includeAnswers: true,
    includeExplanations: true,
    creditCost: 14,
    createdAt: '2026-11-23T14:15:00Z',
    lastPracticedAt: '2026-11-24T10:20:00Z',
    bestScorePercent: 84,
    questions: [
      {
        id: 'q_arch_1',
        format: 'mcq',
        marks: 1,
        difficulty: 'easy',
        topicTag: 'Pipeline Throughput',
        prompt:
          'In an ideal 5-stage instruction pipeline (IF, ID, EX, MEM, WB) with stage latencies of 200ps, 150ps, 250ps, 220ps, and 180ps, what is the minimum clock cycle period ignoring register overhead?',
        options: [
          { id: 'a', label: 'A', text: '150 ps' },
          { id: 'b', label: 'B', text: '200 ps' },
          { id: 'c', label: 'C', text: '250 ps' },
          { id: 'd', label: 'D', text: '1000 ps' },
        ],
        correctOptionId: 'c',
        modelAnswer: '250 ps',
        explanation:
          'A synchronous pipeline clock cycle is governed by the slowest stage (critical path), which is the EX stage at 250 ps.',
      },
      {
        id: 'q_arch_2',
        format: 'mcq',
        marks: 1,
        difficulty: 'medium',
        topicTag: 'Data Hazards',
        prompt:
          'Which hazard occurs when an instruction attempts to read a register before a preceding instruction in the pipeline writes its result back?',
        options: [
          { id: 'a', label: 'A', text: 'WAR (Write-After-Read) anti-dependence' },
          { id: 'b', label: 'B', text: 'RAW (Read-After-Write) true dependence' },
          { id: 'c', label: 'C', text: 'WAW (Write-After-Write) output dependence' },
          { id: 'd', label: 'D', text: 'Structural bus contention' },
        ],
        correctOptionId: 'b',
        modelAnswer: 'RAW (Read-After-Write) true dependence',
        explanation:
          'RAW hazards occur when a later instruction needs a value not yet written by an earlier instruction. Forwarding paths resolve most RAW stalls.',
      },
      {
        id: 'q_arch_3',
        format: 'mcq',
        marks: 1,
        difficulty: 'medium',
        topicTag: 'Load-Use Stall',
        prompt:
          'Even with full ALU-to-ALU data forwarding enabled, how many stall cycles are required when an arithmetic instruction immediately depends on a preceding LW (load word) instruction?',
        options: [
          { id: 'a', label: 'A', text: '0 stall cycles' },
          { id: 'b', label: 'B', text: '1 stall cycle' },
          { id: 'c', label: 'C', text: '2 stall cycles' },
          { id: 'd', label: 'D', text: '3 stall cycles' },
        ],
        correctOptionId: 'b',
        modelAnswer: '1 stall cycle',
        explanation:
          'Memory data is only available at the end of the MEM stage, whereas the dependent instruction needs it at the start of EX. Forwarding from MEM/WB to EX still leaves a 1-cycle bubble.',
      },
      {
        id: 'q_arch_4',
        format: 'mcq',
        marks: 1,
        difficulty: 'hard',
        topicTag: 'Branch Prediction',
        prompt:
          'A 2-bit saturating counter branch predictor starts in the "Weakly Taken" state. After observing outcomes Not-Taken, Not-Taken, Taken, what state does it occupy?',
        options: [
          { id: 'a', label: 'A', text: 'Strongly Taken' },
          { id: 'b', label: 'B', text: 'Weakly Taken' },
          { id: 'c', label: 'C', text: 'Weakly Not-Taken' },
          { id: 'd', label: 'D', text: 'Strongly Not-Taken' },
        ],
        correctOptionId: 'c',
        modelAnswer: 'Weakly Not-Taken',
        explanation:
          'Starting at Weakly Taken (10): Not-Taken moves to Weakly Not-Taken (01); second Not-Taken moves to Strongly Not-Taken (00); Taken increments back to Weakly Not-Taken (01).',
      },
      {
        id: 'q_arch_5',
        format: 'mcq',
        marks: 1,
        difficulty: 'medium',
        topicTag: 'Control Hazards',
        prompt:
          'Moving branch target calculation and register comparison from the EX stage earlier into the ID stage reduces branch misprediction penalty from:',
        options: [
          { id: 'a', label: 'A', text: '4 cycles to 2 cycles' },
          { id: 'b', label: 'B', text: '3 cycles to 1 cycle' },
          { id: 'c', label: 'C', text: '2 cycles to 0 cycles' },
          { id: 'd', label: 'D', text: '1 cycle to 0 cycles' },
        ],
        correctOptionId: 'b',
        modelAnswer: '3 cycles to 1 cycle',
        explanation:
          'Resolving branches in EX requires flushing IF, ID, and EX (3 cycles). Resolving in ID only requires flushing the single instruction fetched in IF (1 cycle).',
      },
      {
        id: 'q_arch_6',
        format: 'short_answer',
        marks: 2,
        difficulty: 'medium',
        topicTag: 'Structural Hazards',
        prompt:
          'Explain why a unified single-ported L1 cache causes a structural hazard in a 5-stage pipeline, and state the standard architectural remedy.',
        modelAnswer:
          'In a 5-stage pipeline, the IF stage fetches an instruction every cycle while the MEM stage accesses data in the same cycle. With a single-ported unified cache, both stages contend for the memory port, forcing a stall. The standard remedy is a split Harvard L1 cache (separate Instruction Cache and Data Cache).',
        explanation:
          'Full 2 marks require identifying the simultaneous IF and MEM stage memory access conflict and naming separate instruction/data caches (or dual-porting).',
      },
      {
        id: 'q_arch_7',
        format: 'short_answer',
        marks: 2,
        difficulty: 'easy',
        topicTag: 'Forwarding Unit',
        prompt:
          'What inputs must the EX-stage Forwarding Unit inspect to detect an EX/MEM hazard on source register Rs?',
        modelAnswer:
          'It checks that EX/MEM.RegWrite is asserted, EX/MEM.RegisterRd is not $zero (0), and EX/MEM.RegisterRd equals ID/EX.RegisterRs.',
        explanation:
          'Checking RegisterRd != 0 prevents erroneously forwarding writes targeting the hardwired zero register.',
      },
      {
        id: 'q_arch_8',
        format: 'long_answer',
        marks: 5,
        difficulty: 'hard',
        topicTag: 'Pipeline Performance Analysis',
        prompt:
          'Compare static branch prediction (predict-not-taken), 1-bit dynamic prediction, and 2-bit saturating counter prediction on a nested loop executing 100 iterations. Explain how each behaves on loop exit and re-entry.',
        modelAnswer:
          '1) Predict-not-taken mispredicts on 99 backward taken branches and predicts correctly only on the final exit (1% accuracy). 2) A 1-bit predictor achieves 98% accuracy on a single loop, but in a nested loop it mispredicts TWICE per outer iteration: once on inner loop exit and again when re-entering the inner loop. 3) A 2-bit saturating counter stays in Strongly Taken after 99 iterations; upon exit it transitions to Weakly Taken, so it still predicts Taken on re-entry—cutting mispredictions from 2 to 1 per inner loop execution.',
        explanation:
          '5-mark rubric: 1.5 marks for predict-not-taken analysis, 1.5 marks for 1-bit double-mispredict mechanism, 2 marks for 2-bit hysteresis benefit.',
      },
    ],
  },
  {
    id: 'bank_chem_02',
    title: 'Stereochemistry & Nucleophilic Substitution',
    subject: 'Organic Chemistry',
    topic: 'Chirality, R/S Configuration & SN1/SN2',
    sourceFileName: 'CHEM204_Stereochem_Ch3.docx',
    sourceFileType: 'DOCX',
    questionType: 'mcq',
    difficulty: 'medium',
    questionCount: 8,
    includeAnswers: true,
    includeExplanations: true,
    creditCost: 8,
    createdAt: '2026-11-22T09:45:00Z',
    lastPracticedAt: '2026-11-24T17:40:00Z',
    bestScorePercent: 88,
    questions: [
      {
        id: 'q_chem_1',
        format: 'mcq',
        marks: 1,
        difficulty: 'easy',
        topicTag: 'Optical Activity',
        prompt:
          'A meso compound is optically inactive despite containing stereocenters primarily because:',
        options: [
          { id: 'a', label: 'A', text: 'It exists exclusively as a 50:50 racemic mixture' },
          { id: 'b', label: 'B', text: 'It possesses an internal plane or center of symmetry' },
          { id: 'c', label: 'C', text: 'Its stereocenters rapidly racemize at room temperature' },
          { id: 'd', label: 'D', text: 'It lacks sp3-hybridized carbon atoms' },
        ],
        correctOptionId: 'b',
        modelAnswer: 'It possesses an internal plane or center of symmetry',
        explanation:
          'Meso compounds are achiral single stereoisomers whose internal symmetry cancels the optical rotation of opposing stereocenters.',
      },
      {
        id: 'q_chem_2',
        format: 'mcq',
        marks: 1,
        difficulty: 'medium',
        topicTag: 'SN2 Stereospecificity',
        prompt:
          'Treating optically pure (R)-2-bromobutane with sodium cyanide (NaCN) in DMSO yields predominantly:',
        options: [
          { id: 'a', label: 'A', text: '(R)-2-methylbutanenitrile via retention' },
          { id: 'b', label: 'B', text: '(S)-2-methylbutanenitrile via Walden inversion' },
          { id: 'c', label: 'C', text: 'A racemic mixture via planar carbocation' },
          { id: 'd', label: 'D', text: '2-butene exclusively via E1 elimination' },
        ],
        correctOptionId: 'b',
        modelAnswer: '(S)-2-methylbutanenitrile via Walden inversion',
        explanation:
          'CN- is a strong nucleophile in a polar aprotic solvent (DMSO), favoring a concerted backside SN2 attack that inverts stereochemistry.',
      },
      {
        id: 'q_chem_3',
        format: 'mcq',
        marks: 1,
        difficulty: 'medium',
        topicTag: 'CIP Priority Rules',
        prompt:
          'According to Cahn-Ingold-Prelog priority rules, which substituent has the highest priority at a chiral center?',
        options: [
          { id: 'a', label: 'A', text: '-CH2OH' },
          { id: 'b', label: 'B', text: '-CHO' },
          { id: 'c', label: 'C', text: '-COOH' },
          { id: 'd', label: 'D', text: '-CH(CH3)2' },
        ],
        correctOptionId: 'c',
        modelAnswer: '-COOH',
        explanation:
          'In -COOH, the carbon is bonded to (O, O, O) due to the double bond to one oxygen and single bond to -OH, outranking -CHO (O, O, H) and -CH2OH (O, H, H).',
      },
      {
        id: 'q_chem_4',
        format: 'mcq',
        marks: 1,
        difficulty: 'hard',
        topicTag: 'SN1 Kinetics',
        prompt:
          'Doubling the concentration of the nucleophile in a pure SN1 solvolysis reaction will:',
        options: [
          { id: 'a', label: 'A', text: 'Double the overall reaction rate' },
          { id: 'b', label: 'B', text: 'Quadruple the overall reaction rate' },
          { id: 'c', label: 'C', text: 'Leave the overall reaction rate unchanged' },
          { id: 'd', label: 'D', text: 'Convert the mechanism to E2' },
        ],
        correctOptionId: 'c',
        modelAnswer: 'Leave the overall reaction rate unchanged',
        explanation:
          'SN1 follows first-order kinetics: Rate = k[Substrate]. The nucleophile enters after the rate-determining carbocation formation step.',
      },
      {
        id: 'q_chem_5',
        format: 'mcq',
        marks: 1,
        difficulty: 'easy',
        topicTag: 'Enantiomers vs Diastereomers',
        prompt:
          'Two stereoisomers that are non-superimposable and NOT mirror images of one another are classified as:',
        options: [
          { id: 'a', label: 'A', text: 'Enantiomers' },
          { id: 'b', label: 'B', text: 'Diastereomers' },
          { id: 'c', label: 'C', text: 'Constitutional isomers' },
          { id: 'd', label: 'D', text: 'Conformational rotamers' },
        ],
        correctOptionId: 'b',
        modelAnswer: 'Diastereomers',
        explanation:
          'Diastereomers differ in configuration at one or more (but not all) stereocenters and possess distinct physical properties.',
      },
      {
        id: 'q_chem_6',
        format: 'mcq',
        marks: 1,
        difficulty: 'medium',
        topicTag: 'Solvent Effects',
        prompt:
          'Which solvent best accelerates an SN2 reaction involving an anionic nucleophile such as I-?',
        options: [
          { id: 'a', label: 'A', text: 'Water (H2O)' },
          { id: 'b', label: 'B', text: 'Methanol (CH3OH)' },
          { id: 'c', label: 'C', text: 'Acetone ((CH3)2CO)' },
          { id: 'd', label: 'D', text: 'Formic acid (HCOOH)' },
        ],
        correctOptionId: 'c',
        modelAnswer: 'Acetone ((CH3)2CO)',
        explanation:
          'Polar aprotic solvents like acetone solvate cations well without hydrogen-bonding to the anionic nucleophile, keeping it reactive.',
      },
      {
        id: 'q_chem_7',
        format: 'mcq',
        marks: 1,
        difficulty: 'hard',
        topicTag: 'Leaving Group Ability',
        prompt:
          'Which leaving group reacts fastest in nucleophilic substitution under identical conditions?',
        options: [
          { id: 'a', label: 'A', text: 'Fluoride (F-)' },
          { id: 'b', label: 'B', text: 'Hydroxide (OH-)' },
          { id: 'c', label: 'C', text: 'Tosylate (TsO-)' },
          { id: 'd', label: 'D', text: 'Methoxide (CH3O-)' },
        ],
        correctOptionId: 'c',
        modelAnswer: 'Tosylate (TsO-)',
        explanation:
          'Tosylate is the conjugate base of a very strong sulfonic acid and is resonance-stabilized over three oxygen atoms, making it an exceptional leaving group.',
      },
      {
        id: 'q_chem_8',
        format: 'mcq',
        marks: 1,
        difficulty: 'medium',
        topicTag: 'Optical Purity',
        prompt:
          'A sample has an observed specific rotation of +12.0 deg, while the pure (+)-enantiomer has a specific rotation of +20.0 deg. What is the percentage of the (-)-enantiomer in the mixture?',
        options: [
          { id: 'a', label: 'A', text: '20%' },
          { id: 'b', label: 'B', text: '40%' },
          { id: 'c', label: 'C', text: '60%' },
          { id: 'd', label: 'D', text: '80%' },
        ],
        correctOptionId: 'a',
        modelAnswer: '20%',
        explanation:
          'Enantiomeric excess = 12/20 = 60% (+). The remaining 40% is racemic (20% (+) and 20% (-)), so the (-)-enantiomer makes up 20%.',
      },
    ],
  },
  {
    id: 'bank_econ_03',
    title: 'Monetary Policy & IS-LM Equilibrium',
    subject: 'Macroeconomics',
    topic: 'Central Bank Operations & Liquidity Trap',
    sourceFileName: 'ECON210_ISLM_Lecture.txt',
    sourceFileType: 'TXT',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionCount: 5,
    includeAnswers: true,
    includeExplanations: true,
    creditCost: 10,
    createdAt: '2026-11-19T16:30:00Z',
    lastPracticedAt: undefined,
    bestScorePercent: undefined,
    questions: [
      {
        id: 'q_econ_1',
        format: 'short_answer',
        marks: 2,
        difficulty: 'easy',
        topicTag: 'Open Market Operations',
        prompt:
          'Describe the immediate effect of an expansionary open-market purchase of government bonds on the LM curve and equilibrium interest rate.',
        modelAnswer:
          'The purchase increases the real money supply, shifting the LM curve downward and to the right. At the initial output level, excess money supply drives down the equilibrium interest rate, stimulating investment and increasing equilibrium output.',
        explanation:
          'Award 1 mark for rightward LM shift via higher money supply and 1 mark for lower interest rate / higher output outcome.',
      },
      {
        id: 'q_econ_2',
        format: 'short_answer',
        marks: 2,
        difficulty: 'medium',
        topicTag: 'Crowding Out',
        prompt:
          'Explain why fiscal expansion (higher government spending) can lead to partial crowding out of private investment.',
        modelAnswer:
          'Higher government spending shifts IS right, raising output and transactions demand for money. With fixed money supply, the equilibrium interest rate rises, which increases borrowing costs and reduces interest-sensitive private investment.',
        explanation:
          'Key mechanism: IS shift -> higher money demand -> higher interest rate -> lower private investment.',
      },
      {
        id: 'q_econ_3',
        format: 'short_answer',
        marks: 2,
        difficulty: 'hard',
        topicTag: 'Liquidity Trap',
        prompt:
          'Why does conventional monetary policy become ineffective inside a liquidity trap?',
        modelAnswer:
          'At near-zero nominal interest rates, bonds and money become near-perfect substitutes, making the LM curve horizontal. Expanding the money supply is absorbed into idle cash balances without lowering interest rates further or stimulating investment.',
        explanation:
          'Award full credit for mentioning horizontal LM segment / zero lower bound and inability to reduce interest rates further.',
      },
      {
        id: 'q_econ_4',
        format: 'short_answer',
        marks: 2,
        difficulty: 'medium',
        topicTag: 'Multiplier Effect',
        prompt:
          'In a closed economy with marginal propensity to consume (MPC) = 0.75 and proportional tax rate t = 0.2, calculate the autonomous spending multiplier.',
        modelAnswer:
          'Multiplier = 1 / [1 - MPC(1 - t)] = 1 / [1 - 0.75(0.8)] = 1 / (1 - 0.6) = 1 / 0.4 = 2.5.',
        explanation:
          '1 mark for the tax-adjusted multiplier formula and 1 mark for computing 2.5 accurately.',
      },
      {
        id: 'q_econ_5',
        format: 'short_answer',
        marks: 2,
        difficulty: 'medium',
        topicTag: 'Policy Mix',
        prompt:
          'State how a central bank and treasury can coordinate an IS-LM policy mix to raise output while keeping the interest rate constant.',
        modelAnswer:
          'Combine expansionary fiscal policy (shifting IS right, which pushes rates up) with accommodative expansionary monetary policy (shifting LM right, which pulls rates down) so output rises while the interest rate remains unchanged.',
        explanation:
          'Both curves shift rightward by calibrated magnitudes to neutralize the interest rate pressure.',
      },
    ],
  },
  {
    id: 'bank_bio_04',
    title: 'Signal Transduction & Gene Regulation',
    subject: 'Molecular Cell Biology',
    topic: 'GPCR Pathways & Operon Control',
    sourceFileName: 'BIO312_Cell_Signaling.pdf',
    sourceFileType: 'PDF',
    questionType: 'mcq',
    difficulty: 'easy',
    questionCount: 6,
    includeAnswers: true,
    includeExplanations: true,
    creditCost: 6,
    createdAt: '2026-11-17T11:10:00Z',
    lastPracticedAt: '2026-11-21T19:05:00Z',
    bestScorePercent: 83,
    questions: [
      {
        id: 'q_bio_1',
        format: 'mcq',
        marks: 1,
        difficulty: 'easy',
        topicTag: 'GPCR Activation',
        prompt:
          'Upon ligand binding to a G-protein-coupled receptor (GPCR), the receptor acts as a guanine nucleotide exchange factor (GEF) that promotes:',
        options: [
          { id: 'a', label: 'A', text: 'Hydrolysis of ATP to cAMP directly by the receptor' },
          { id: 'b', label: 'B', text: 'Exchange of GDP for GTP on the G-alpha subunit' },
          { id: 'c', label: 'C', text: 'Phosphorylation of tyrosine residues on nuclear lamins' },
          { id: 'd', label: 'D', text: 'Direct opening of voltage-gated sodium channels' },
        ],
        correctOptionId: 'b',
        modelAnswer: 'Exchange of GDP for GTP on the G-alpha subunit',
        explanation:
          'Ligand-bound GPCR triggers GDP release and GTP binding on G-alpha, causing dissociation from G-beta-gamma.',
      },
      {
        id: 'q_bio_2',
        format: 'mcq',
        marks: 1,
        difficulty: 'easy',
        topicTag: 'Second Messengers',
        prompt:
          'Which enzyme catalyzes the conversion of ATP into cyclic AMP (cAMP) following Gs-alpha activation?',
        options: [
          { id: 'a', label: 'A', text: 'Phospholipase C' },
          { id: 'b', label: 'B', text: 'Adenylyl cyclase' },
          { id: 'c', label: 'C', text: 'Protein kinase A' },
          { id: 'd', label: 'D', text: 'Phosphodiesterase' },
        ],
        correctOptionId: 'b',
        modelAnswer: 'Adenylyl cyclase',
        explanation:
          'Adenylyl cyclase synthesizes cAMP from ATP; phosphodiesterase breaks cAMP down to AMP.',
      },
      {
        id: 'q_bio_3',
        format: 'mcq',
        marks: 1,
        difficulty: 'medium',
        topicTag: 'Lac Operon',
        prompt:
          'In E. coli, maximal transcription of the lac operon occurs under which environmental condition?',
        options: [
          { id: 'a', label: 'A', text: 'High glucose and high lactose' },
          { id: 'b', label: 'B', text: 'High glucose and low lactose' },
          { id: 'c', label: 'C', text: 'Low glucose and high lactose' },
          { id: 'd', label: 'D', text: 'Low glucose and low lactose' },
        ],
        correctOptionId: 'c',
        modelAnswer: 'Low glucose and high lactose',
        explanation:
          'Low glucose elevates cAMP so CAP-cAMP activates transcription, while high lactose supplies allolactose to inactivate the lac repressor.',
      },
      {
        id: 'q_bio_4',
        format: 'mcq',
        marks: 1,
        difficulty: 'medium',
        topicTag: 'IP3/DAG Pathway',
        prompt:
          'Inositol 1,4,5-trisphosphate (IP3) diffuses through the cytosol to trigger the release of which ion from the endoplasmic reticulum?',
        options: [
          { id: 'a', label: 'A', text: 'K+' },
          { id: 'b', label: 'B', text: 'Ca2+' },
          { id: 'c', label: 'C', text: 'Mg2+' },
          { id: 'd', label: 'D', text: 'Cl-' },
        ],
        correctOptionId: 'b',
        modelAnswer: 'Ca2+',
        explanation:
          'IP3 binds ligand-gated Ca2+ channels on the ER membrane, elevating cytosolic calcium to activate PKC and calmodulin.',
      },
      {
        id: 'q_bio_5',
        format: 'mcq',
        marks: 1,
        difficulty: 'easy',
        topicTag: 'Signal Termination',
        prompt:
          'Which enzyme terminates cAMP signaling by hydrolyzing cAMP into 5\'-AMP?',
        options: [
          { id: 'a', label: 'A', text: 'Cyclic nucleotide phosphodiesterase' },
          { id: 'b', label: 'B', text: 'Guanylyl cyclase' },
          { id: 'c', label: 'C', text: 'Protein phosphatase 1' },
          { id: 'd', label: 'D', text: 'MAP kinase kinase' },
        ],
        correctOptionId: 'a',
        modelAnswer: 'Cyclic nucleotide phosphodiesterase',
        explanation:
          'Phosphodiesterases cleave the 3\',5\'-cyclic phosphodiester bond of cAMP to rapidly reset the pathway.',
      },
      {
        id: 'q_bio_6',
        format: 'mcq',
        marks: 1,
        difficulty: 'medium',
        topicTag: 'RTK Signaling',
        prompt:
          'Receptor tyrosine kinases (RTKs) typically initiate intracellular signaling cascades via:',
        options: [
          { id: 'a', label: 'A', text: 'Ligand-induced dimerization and cross-autophosphorylation' },
          { id: 'b', label: 'B', text: 'Cleavage of a nuclear localization peptide' },
          { id: 'c', label: 'C', text: 'Direct binding to promoter TATA boxes' },
          { id: 'd', label: 'D', text: 'Trimeric G-protein dissociation' },
        ],
        correctOptionId: 'a',
        modelAnswer: 'Ligand-induced dimerization and cross-autophosphorylation',
        explanation:
          'Dimerization brings intracellular kinase domains together so each phosphorylates tyrosine residues on its partner, creating SH2 docking sites.',
      },
    ],
  },
];

export function calculateCreditCost(config: {
  questionCount: number;
  questionType: GenerateQuestionConfig['questionType'];
  includeExplanations: boolean;
}): number {
  const basePerQuestion =
    config.questionType === 'mcq'
      ? 1
      : config.questionType === 'short_answer'
      ? 2
      : config.questionType === 'long_answer'
      ? 3
      : 1.5;
  const explanationFactor = config.includeExplanations ? 1.2 : 1;
  return Math.max(1, Math.round(config.questionCount * basePerQuestion * explanationFactor));
}

export function buildDemoQuestionBank(config: GenerateQuestionConfig): QuestionBank {
  const now = new Date().toISOString();
  const creditCost = calculateCreditCost(config);
  const questions: Question[] = [];

  const resolveFormat = (idx: number): SingleQuestionFormat => {
    if (config.questionType !== 'mixed') return config.questionType;
    if (idx % 5 === 4) return 'long_answer';
    if (idx % 3 === 2) return 'short_answer';
    return 'mcq';
  };

  const resolveDifficulty = (idx: number): Exclude<DifficultyLevel, 'mixed'> => {
    if (config.difficulty !== 'mixed') return config.difficulty;
    const cycle: Exclude<DifficultyLevel, 'mixed'>[] = ['easy', 'medium', 'hard'];
    return cycle[idx % cycle.length];
  };

  for (let i = 0; i < config.questionCount; i++) {
    const format = resolveFormat(i);
    const diff = resolveDifficulty(i);
    const num = i + 1;
    const topicLabel = config.topic.trim() || config.subject.trim();

    if (format === 'mcq') {
      questions.push({
        id: `q_gen_${Date.now()}_${num}`,
        format: 'mcq',
        marks: 1,
        difficulty: diff,
        topicTag: topicLabel,
        prompt: `[Demo Question ${num}] In ${config.subject} (${topicLabel}), which statement best characterizes the primary principle extracted from "${config.document.name}"?`,
        options: [
          {
            id: 'a',
            label: 'A',
            text: `Core boundary condition governing ${topicLabel} under standard assumptions`,
          },
          {
            id: 'b',
            label: 'B',
            text: `Inverse relationship occurring only when ${topicLabel} parameters vanish`,
          },
          {
            id: 'c',
            label: 'C',
            text: `Secondary approximation valid outside the ${config.subject} domain`,
          },
          {
            id: 'd',
            label: 'D',
            text: `Unconstrained static state independent of system inputs`,
          },
        ],
        correctOptionId: 'a',
        modelAnswer: `Core boundary condition governing ${topicLabel} under standard assumptions`,
        explanation: config.includeExplanations
          ? `Demo Explanation: Option A aligns with the foundational definition in ${topicLabel}. When connected to the C backend, this explanation is synthesized directly from ${config.document.name}.`
          : undefined,
      });
    } else if (format === 'short_answer') {
      questions.push({
        id: `q_gen_${Date.now()}_${num}`,
        format: 'short_answer',
        marks: 2,
        difficulty: diff,
        topicTag: topicLabel,
        prompt: `[Demo 2-Mark Question ${num}] Briefly define the key mechanism behind ${topicLabel} in ${config.subject} and state one practical implication.`,
        modelAnswer: `A concise 2-mark response identifies the core mechanism of ${topicLabel} and connects it to one measurable effect or real-world application within ${config.subject}.`,
        explanation: config.includeExplanations
          ? `Demo Rubric: 1 mark for accurate definition of ${topicLabel}; 1 mark for a valid practical implication.`
          : undefined,
      });
    } else {
      questions.push({
        id: `q_gen_${Date.now()}_${num}`,
        format: 'long_answer',
        marks: 5,
        difficulty: diff,
        topicTag: topicLabel,
        prompt: `[Demo 5-Mark Question ${num}] Analyze the theoretical foundations and edge cases of ${topicLabel} in ${config.subject}. Structure your response with clear assumptions, step-by-step reasoning, and an illustrative example.`,
        modelAnswer: `1) Assumptions & Scope: Establish boundary conditions for ${topicLabel}. 2) Core Derivation / Mechanism: Detail how variables interact within ${config.subject}. 3) Edge Cases & Example: Discuss failure modes or exceptions referenced in ${config.document.name}.`,
        explanation: config.includeExplanations
          ? `Demo 5-Mark Rubric: 1.5 marks for assumptions, 2 marks for analytical reasoning, 1.5 marks for edge-case example.`
          : undefined,
      });
    }
  }

  return {
    id: `bank_${Date.now()}`,
    title: config.topic.trim()
      ? `${config.topic.trim()}`
      : `${config.subject.trim()} Study Set`,
    subject: config.subject.trim(),
    topic: config.topic.trim() || 'Comprehensive Review',
    sourceFileName: config.document.name,
    sourceFileType: config.document.extension.toUpperCase(),
    questionType: config.questionType,
    difficulty: config.difficulty,
    questionCount: config.questionCount,
    includeAnswers: config.includeAnswers,
    includeExplanations: config.includeExplanations,
    creditCost,
    createdAt: now,
    questions,
  };
}
