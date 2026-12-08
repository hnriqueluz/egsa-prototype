import React, { useState } from 'react';
import { useGasReceipts } from '../context/GasReceiptContext';
import { exportTutorialPdf } from '../utils/exportTutorialPdf';
import {
  BookOpen,
  ClipboardList,
  CheckCircle2,
  AlertTriangle,
  Building2,
  Calendar,
  FileSpreadsheet,
  FileDown,
  Layers,
  Calculator,
  ShieldCheck,
  Search,
  ArrowRight,
  HelpCircle,
  FileText,
  RotateCcw,
  Play,
  Lightbulb,
  ChevronRight,
  Info,
  Award,
  Download,
  CheckCircle,
  XCircle
} from 'lucide-react';

type TutorialTab =
  | 'visao_geral'
  | 'passo_a_passo'
  | 'simulador'
  | 'quiz'
  | 'gestao_tabela'
  | 'exportacao'
  | 'faq';

interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIdx: number;
  explanation: string;
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    question: 'Quando você abre o formulário em qualquer unidade do grupo, como vem a data e a hora?',
    options: [
      'Com a data do último lançamento antigo',
      'Já preenchidas com o dia e o horário atuais, prontas para conferir ou ajustar',
      'Totalmente em branco para digitar tudo do zero'
    ],
    correctIdx: 1,
    explanation:
      'Ao abrir o formulário em qualquer empresa, a data de hoje e o horário atual já aparecem preenchidos. Se precisar registrar uma entrega de outro dia ou horário, basta clicar no campo e ajustar.'
  },
  {
    id: 2,
    question: 'Se chegarem 14 cilindros de Stargold Plus (10 m³ cada), qual volume aparece no total?',
    options: [
      '14 m³',
      '140 m³ (calculados na hora pelo sistema)',
      '1.400 m³'
    ],
    correctIdx: 1,
    explanation:
      'Você informa apenas a quantidade física recebida (14 cilindros) e o sistema multiplica automaticamente pelo fator da embalagem (10), mostrando 140 m³ sem precisar usar calculadora.'
  },
  {
    id: 3,
    question: 'Quando o sistema confirma que um recebimento foi salvo com sucesso?',
    options: [
      'Antes mesmo de enviar os dados',
      'Somente após confirmar que o registro foi gravado no banco de dados',
      'Apenas quando você exporta uma planilha'
    ],
    correctIdx: 1,
    explanation:
      'A tela de confirmação só aparece depois que o banco de dados confirma que o recebimento foi gravado com segurança. Se houver falta de conexão ou erro de preenchimento, você recebe um aviso claro para tentar novamente.'
  }
];

export const OnboardingTutorial: React.FC = () => {
  const { setActiveTab, goToAdminSection, openMasterSecurityModal, selectedCompany, companies, showToast } = useGasReceipts();
  const [activeTab, setActiveTabLocal] = useState<TutorialTab>('visao_geral');
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);

  // Estado do simulador prático
  const [simGas, setSimGas] = useState<string>(
    '0717.000.012 - CILINDRO DE STARGOLD PLUS CILINDRO T 10M3 - 40044919'
  );
  const [simQty, setSimQty] = useState<number>(14);
  const [simUnit, setSimUnit] = useState<string>('Cilindros');
  const [simNf, setSimNf] = useState<string>('NF-004582');
  const [simResponsible, setSimResponsible] = useState<string>('João Silva');
  const [simSector, setSimSector] = useState<string>('UBR');
  const [simQtyCheck, setSimQtyCheck] = useState<'Conforme' | 'Não conforme'>('Conforme');
  const [simPkgCheck, setSimPkgCheck] = useState<'Conforme' | 'Não conforme'>('Conforme');
  const [simDocCheck, setSimDocCheck] = useState<'Conforme' | 'Não conforme'>('Conforme');

  // Estado do Teste Rápido
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});
  const [quizScore, setQuizScore] = useState<number | null>(null);

  const getSimFactor = () => {
    if (simGas.includes('0717.000.011') || simGas.includes('160M3')) return 160;
    if (
      simGas.includes('0717.000.004') ||
      simGas.includes('0717.000.006') ||
      simGas.includes('0717.000.020') ||
      simGas.includes('0717.000.024')
    ) {
      return 120;
    }
    if (simUnit === 'Cesta' && simGas.includes('ACETILENO')) return 1;
    if (simGas.includes('DESP-') || simGas.includes('GLP') || simGas.includes('EMPILHADEIRA')) {
      return 1;
    }
    if (simUnit === 'Cilindros') return 10;
    if (simUnit === 'Cesta') return 160;
    return 1;
  };

  const simFactor = getSimFactor();
  const simConverted = Math.round(simQty * simFactor * 100) / 100;
  const isSimOverallConforme =
    simQtyCheck === 'Conforme' && simPkgCheck === 'Conforme' && simDocCheck === 'Conforme';

  const handleExportPdf = () => {
    try {
      setIsExportingPdf(true);
      exportTutorialPdf(selectedCompany);
      showToast('Guia do usuário em PDF gerado com sucesso.', 'success');
    } catch (err) {
      console.error('Erro ao gerar guia em PDF:', err);
      showToast('Não foi possível gerar o PDF do guia.', 'error');
    } finally {
      setTimeout(() => setIsExportingPdf(false), 600);
    }
  };

  const handleAnswerQuiz = (qId: number, optIdx: number) => {
    setUserAnswers(prev => ({ ...prev, [qId]: optIdx }));
  };

  const handleFinishQuiz = () => {
    let score = 0;
    QUIZ_QUESTIONS.forEach(q => {
      if (userAnswers[q.id] === q.correctIdx) {
        score++;
      }
    });
    setQuizScore(score);
  };

  const handleResetQuiz = () => {
    setUserAnswers({});
    setQuizScore(null);
  };

  return (
    <div className="max-w-5xl mx-auto py-4 sm:py-8 px-3 sm:px-6 space-y-6">
      {/* Cabeçalho Principal do Guia */}
      <div className="bg-gradient-to-r from-[#0D213A] via-[#17365D] to-[#1E4976] rounded-2xl p-5 sm:p-7 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 pointer-events-none flex items-center justify-end pr-8">
          <BookOpen className="w-56 h-56 text-sky-300" />
        </div>

        <div className="relative z-10 max-w-2xl space-y-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-200 tracking-wide">
            <BookOpen className="w-4 h-4 text-sky-300" />
            <span>Guia Prático de Uso · EGSA do Brasil</span>
          </span>

          <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
            Como usar o Controle de Recebimento de Gases
          </h1>

          <p className="text-xs sm:text-sm text-sky-100/90 leading-relaxed">
            Aqui você aprende passo a passo como registrar a chegada de cilindros e cestas no pátio,
            conferir a quantidade convertida em m³, anexar fotos e emitir relatórios em PDF ou Excel com rapidez e segurança.
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={isExportingPdf}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{isExportingPdf ? 'Gerando PDF...' : 'Baixar Guia em PDF'}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('formulario')}
              className="px-4 py-2 bg-[#0284C7] hover:bg-sky-500 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer"
            >
              <ClipboardList className="w-4 h-4" />
              <span>Ir para o Formulário</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => goToAdminSection('controle')}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs rounded-xl border border-white/20 transition-all flex items-center gap-2 cursor-pointer"
            >
              <span>Central de Controle</span>
            </button>

            <button
              type="button"
              onClick={openMasterSecurityModal}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs rounded-xl border border-white/20 transition-all flex items-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-sky-300" />
              <span>Senha & Usuários</span>
            </button>
          </div>
        </div>
      </div>

      {/* Abas de Navegação do Guia */}
      <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 border-b border-slate-200 scrollbar-none">
        {[
          { id: 'visao_geral', label: '1. O que faz e Unidades', icon: Building2 },
          { id: 'passo_a_passo', label: '2. Passo a Passo', icon: ClipboardList },
          { id: 'simulador', label: '3. Simulador Prático', icon: Play },
          { id: 'quiz', label: '4. Teste Rápido', icon: Award },
          { id: 'gestao_tabela', label: '5. Histórico e Filtros', icon: Search },
          { id: 'exportacao', label: '6. PDF e Excel', icon: FileDown },
          { id: 'faq', label: '7. Dúvidas Comuns', icon: HelpCircle }
        ].map(tab => {
          const Icon = tab.icon;
          const isCurrent = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTabLocal(tab.id as TutorialTab)}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
                isCurrent
                  ? 'bg-[#17365D] text-white shadow-sm'
                  : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200/80'
              }`}
            >
              <Icon className={`w-4 h-4 ${isCurrent ? 'text-sky-300' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ABA 1: VISÃO GERAL E UNIDADES */}
      {activeTab === 'visao_geral' && (
        <div className="space-y-5 animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 text-[#17365D]">
              <div className="p-2.5 rounded-xl bg-sky-50 text-[#17365D]">
                <Lightbulb className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  Para que serve o aplicativo no dia a dia?
                </h3>
                <p className="text-xs text-slate-500">
                  Mais agilidade na conferência do caminhão e zero dúvida na hora de fechar os números
                </p>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Em vez de anotar entregas em papel ou fazer contas de cabeça na portaria, você preenche tudo direto pelo celular ou computador em menos de um minuto. O sistema resolve três problemas comuns:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200 text-xs space-y-1">
                <span className="font-bold text-rose-800 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  Diferença com a Nota Fiscal
                </span>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  Qualquer divergência na quantidade, estado do cilindro ou documentação fica registrada na hora com observação.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs space-y-1">
                <span className="font-bold text-amber-800 flex items-center gap-1.5">
                  <Calculator className="w-4 h-4 text-amber-600 shrink-0" />
                  Contas de conversão em m³
                </span>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  Cilindros de 10 m³ e cestas de 120 m³ ou 160 m³ são convertidos automaticamente assim que você escolhe o gás.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200 text-xs space-y-1">
                <span className="font-bold text-sky-800 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0" />
                  Comprovação por foto
                </span>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  Cada foto tirada ganha automaticamente data, hora, nome da empresa, NF e conferente gravados na imagem.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-[#17365D] font-bold text-sm">
                <Building2 className="w-5 h-5" />
                <span>As 4 unidades do grupo</span>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                Cada unidade tem sua própria lista de gases, fornecedores e setores. Antes de começar a preencher, basta conferir o seletor <strong>Unidade de Negócio</strong> no topo do formulário:
              </p>

              <div className="space-y-2 text-xs">
                {companies.map(c => (
                  <div
                    key={c.id}
                    className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">{c.displayName}</div>
                      <div className="text-[11px] text-slate-500">
                        {c.sectors.length} setores · {c.gasCatalog.length} gases cadastrados
                      </div>
                    </div>
                    {c.isPrimary && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#17365D] text-white">
                        Principal
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-[#17365D] font-bold text-sm">
                <Calendar className="w-5 h-5" />
                <span>Data e horário automáticos</span>
              </div>

              <div className="p-3.5 bg-sky-50 rounded-xl border border-sky-100 text-xs text-slate-700 space-y-2">
                <p className="leading-relaxed">
                  Ao abrir o formulário em qualquer unidade, a <strong>data de hoje ({new Date().toLocaleDateString('pt-BR')})</strong> e o horário atual já vêm preenchidos.
                </p>
                <p className="leading-relaxed text-slate-600">
                  O ícone verde indica que a data e o horário estão corretos. Se precisar lançar uma entrega de outro horário ou dia, basta clicar e alterar; para voltar ao horário exato do momento, clique em <strong>Agora</strong>.
                </p>
              </div>

              <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-100 text-xs text-emerald-900 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Confirmação segura no banco de dados</span>
                </div>
                <p className="text-[11px] text-slate-700 leading-relaxed">
                  Ao clicar em &quot;Salvar Recebimento&quot;, o aplicativo envia o registro ao banco de dados central e só mostra a tela de confirmação depois que a gravação é confirmada. Nada se perde ao atualizar a página ou trocar de aparelho.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ABA 2: PASSO A PASSO */}
      {activeTab === 'passo_a_passo' && (
        <div className="space-y-4 animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-[#17365D]" />
                <span>Passo a passo para registrar um recebimento</span>
              </h3>
              <button
                type="button"
                onClick={() => setActiveTab('formulario')}
                className="text-xs text-[#0284C7] font-semibold hover:underline flex items-center gap-1 cursor-pointer shrink-0"
              >
                <span>Abrir Formulário</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {[
                {
                  step: '1',
                  title: 'Acesso direto no pátio (sem login)',
                  desc: 'O formulário de recebimento abre pronto para uso na tela inicial, sem pedir usuário ou senha ao conferente. O login Master protege apenas o Painel Administrativo.'
                },
                {
                  step: '2',
                  title: 'Escolher a Unidade e conferir Data/Hora',
                  desc: 'Selecione a empresa no campo Unidade de Negócio. A data de hoje e o horário atual já aparecem prontos com sinal verde de validação.'
                },
                {
                  step: '3',
                  title: 'Informar a Nota Fiscal (opcional)',
                  desc: 'Digite o número da NF ou clique em "OCR" para anexar a foto/PDF da nota e tentar preencher o número automaticamente.'
                },
                {
                  step: '4',
                  title: 'Selecionar o Gás e a Quantidade',
                  desc: 'Escolha o gás pelo nome e código da lista (separada por fornecedor) e ajuste a quantidade com os botões - e + ou atalhos de lote.'
                },
                {
                  step: '5',
                  title: 'Adicionar outros gases da mesma nota',
                  desc: 'Se vier mais de um tipo de gás na mesma entrega, clique em "Adicionar outro gás". O sistema soma o total convertido na hora.'
                },
                {
                  step: '6',
                  title: 'Indicar Setor e Conferente',
                  desc: 'Escolha o setor de destino (Criogenia, Vaso, UBR, Reforma, etc.) e digite o nome de quem conferiu a entrega no pátio.'
                },
                {
                  step: '7',
                  title: 'Marcar a Conferência de 3 pontos',
                  desc: 'Indique "Conforme" ou "Não conforme" para Quantidade, Embalagens e Documentação. Se houver qualquer problema, descreva em Observações.'
                },
                {
                  step: '8',
                  title: 'Anexar foto e salvar',
                  desc: 'Tire a foto pela câmera ou escolha da galeria. A imagem recebe os dados da entrega automaticamente. Clique em "Salvar Recebimento" e aguarde a confirmação.'
                }
              ].map(item => (
                <div
                  key={item.step}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/90 flex items-start gap-3"
                >
                  <div className="w-7 h-7 rounded-lg bg-[#17365D] text-white font-bold text-xs flex items-center justify-center shrink-0">
                    {item.step}
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-semibold text-xs text-slate-900">{item.title}</h4>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveTab('formulario')}
                className="px-4 py-2 bg-[#17365D] hover:bg-[#0D213A] text-white font-semibold text-xs rounded-xl shadow transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <span>Ir para o Formulário</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ABA 3: SIMULADOR PRÁTICO */}
      {activeTab === 'simulador' && (
        <div className="space-y-4 animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0284C7]">
                  <Play className="w-3.5 h-3.5" />
                  <span>Simulação sem salvar no banco</span>
                </span>
                <h3 className="font-bold text-base text-slate-900">
                  Teste como o cálculo funciona na prática
                </h3>
                <p className="text-xs text-slate-500">
                  Mude o gás, a quantidade ou a conferência abaixo e veja o volume convertido e o resumo mudarem na hora.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSimGas('0717.000.012 - CILINDRO DE STARGOLD PLUS CILINDRO T 10M3 - 40044919');
                  setSimQty(14);
                  setSimUnit('Cilindros');
                  setSimNf('NF-004582');
                  setSimSector('UBR');
                  setSimQtyCheck('Conforme');
                  setSimPkgCheck('Conforme');
                  setSimDocCheck('Conforme');
                }}
                className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 p-1 cursor-pointer"
                title="Voltar ao exemplo inicial"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reiniciar</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-6 p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3.5">
                <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider">
                  Dados de exemplo da entrega
                </h4>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700">Gás entregue</label>
                  <select
                    value={simGas}
                    onChange={e => setSimGas(e.target.value)}
                    className="w-full text-xs h-9 px-2.5 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="0717.000.012 - CILINDRO DE STARGOLD PLUS CILINDRO T 10M3 - 40044919">
                      0717.000.012 · STARGOLD PLUS T 10M3 (White Martins)
                    </option>
                    <option value="0717.000.003 - OXIGENIO GASOSO">
                      0717.000.003 · OXIGENIO GASOSO (White Martins)
                    </option>
                    <option value="0717.000.004 - OXIGENIO IND CES LINDE 600L 120M3V">
                      0717.000.004 · OXIGENIO CES LINDE 120M3 (White Martins)
                    </option>
                    <option value="0717.000.011 - CES STARGOLD PLUS - CILINDRO DE GÁS COM CAPACIDADE DE 10M³">
                      0717.000.011 · CES STARGOLD PLUS 160M3 (White Martins)
                    </option>
                    <option value="0717.000.020 - NITROGENIO CES LINDE 600L 120M3V">
                      0717.000.020 · NITROGENIO CES LINDE 120M3 (Messer)
                    </option>
                    <option value="0717.000.002 - CILINDRO DE ARGONIO GASOSO">
                      0717.000.002 · CILINDRO DE ARGONIO GASOSO (White Martins)
                    </option>
                    <option value="DESP-002 - GAS EMPILHADEIRA">
                      DESP-002 · GAS EMPILHADEIRA (Copa Energia)
                    </option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700">Quantidade</label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSimQty(q => Math.max(1, q - 1))}
                        className="w-8 h-8 rounded-lg bg-white border border-slate-300 font-bold text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        value={simQty}
                        onChange={e => setSimQty(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full text-xs h-8 text-center rounded-lg border border-slate-300 bg-white font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => setSimQty(q => q + 1)}
                        className="w-8 h-8 rounded-lg bg-white border border-slate-300 font-bold text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700">Unidade</label>
                    <select
                      value={simUnit}
                      onChange={e => setSimUnit(e.target.value)}
                      className="w-full text-xs h-8 px-2 rounded-lg border border-slate-300 bg-white"
                    >
                      <option value="Cilindros">Cilindros</option>
                      <option value="Cesta">Cesta</option>
                      <option value="m³">m³</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700">Nota Fiscal</label>
                    <input
                      type="text"
                      value={simNf}
                      onChange={e => setSimNf(e.target.value)}
                      className="w-full text-xs h-8 px-2 rounded-lg border border-slate-300 bg-white font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700">Setor</label>
                    <select
                      value={simSector}
                      onChange={e => setSimSector(e.target.value)}
                      className="w-full text-xs h-8 px-2 rounded-lg border border-slate-300 bg-white"
                    >
                      <option value="UBR">UBR</option>
                      <option value="Criogenia">Criogenia</option>
                      <option value="Vaso">Vaso</option>
                      <option value="Semi Acabado">Semi Acabado</option>
                      <option value="Montagem Final">Montagem Final</option>
                      <option value="Reforma">Reforma</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700">Conferente</label>
                  <input
                    type="text"
                    value={simResponsible}
                    onChange={e => setSimResponsible(e.target.value)}
                    className="w-full text-xs h-8 px-2 rounded-lg border border-slate-300 bg-white"
                  />
                </div>

                <div className="space-y-1.5 pt-1">
                  <label className="text-[11px] font-semibold text-slate-700">
                    Clique para testar a conferência:
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() =>
                        setSimQtyCheck(c => (c === 'Conforme' ? 'Não conforme' : 'Conforme'))
                      }
                      className={`py-1.5 px-1 rounded-lg border font-semibold text-center cursor-pointer transition-all ${
                        simQtyCheck === 'Conforme'
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                          : 'bg-rose-50 border-rose-300 text-rose-700'
                      }`}
                    >
                      Qtd: {simQtyCheck}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSimPkgCheck(c => (c === 'Conforme' ? 'Não conforme' : 'Conforme'))
                      }
                      className={`py-1.5 px-1 rounded-lg border font-semibold text-center cursor-pointer transition-all ${
                        simPkgCheck === 'Conforme'
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                          : 'bg-rose-50 border-rose-300 text-rose-700'
                      }`}
                    >
                      Embalagem: {simPkgCheck}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSimDocCheck(c => (c === 'Conforme' ? 'Não conforme' : 'Conforme'))
                      }
                      className={`py-1.5 px-1 rounded-lg border font-semibold text-center cursor-pointer transition-all ${
                        simDocCheck === 'Conforme'
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                          : 'bg-rose-50 border-rose-300 text-rose-700'
                      }`}
                    >
                      Doc: {simDocCheck}
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 p-5 bg-[#17365D] text-white rounded-xl shadow-lg flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-sky-400/25 pb-2.5">
                    <span className="text-xs font-bold text-sky-200 tracking-wide">
                      RESULTADO DO RECEBIMENTO
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold ${
                        isSimOverallConforme
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                          : 'bg-rose-500/30 text-rose-200 border border-rose-400/30'
                      }`}
                    >
                      {isSimOverallConforme ? 'Conforme' : 'Não conforme'}
                    </span>
                  </div>

                  <div className="bg-white/10 rounded-xl p-3 border border-white/10 space-y-1">
                    <div className="text-[11px] text-sky-200 font-medium">
                      Volume total convertido:
                    </div>
                    <div className="text-3xl font-extrabold text-white font-mono flex items-baseline gap-1.5">
                      <span>{simConverted.toLocaleString('pt-BR')}</span>
                      <span className="text-base font-normal text-sky-200">m³</span>
                    </div>
                    <div className="text-[11px] text-sky-300/80">
                      Entrada: {simQty} {simUnit} · Fator aplicado: ×{simFactor}
                    </div>
                  </div>

                  <div className="p-3 bg-black/25 rounded-xl border border-white/10 text-xs space-y-1.5 font-mono">
                    <div className="text-[10px] text-sky-300 font-bold uppercase tracking-wider pb-1 border-b border-white/10">
                      Resumo que vai para o registro e foto
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sky-200">Unidade:</span>
                      <span className="text-white font-bold">EGSA DO BRASIL</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sky-200">Data:</span>
                      <span className="text-white">{new Date().toLocaleDateString('pt-BR')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sky-200">Nota Fiscal:</span>
                      <span className="text-white font-bold">{simNf || 'Sem NF'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sky-200">Setor / Conferente:</span>
                      <span className="text-white">
                        {simSector} · {simResponsible || '—'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 text-[11px] text-sky-200/80 flex items-center gap-1.5 border-t border-sky-400/20">
                  <Lightbulb className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <span>
                    Basta escolher o gás e a quantidade no formulário real que esse cálculo aparece pronto.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ABA 4: TESTE RÁPIDO */}
      {activeTab === 'quiz' && (
        <div className="space-y-4 animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-1">
                <h3 className="font-bold text-base text-slate-900">
                  Teste rápido: 3 perguntas sobre o uso diário
                </h3>
                <p className="text-xs text-slate-500">
                  Marque as respostas para conferir se ficou tudo claro.
                </p>
              </div>

              {quizScore !== null && (
                <button
                  type="button"
                  onClick={handleResetQuiz}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Refazer</span>
                </button>
              )}
            </div>

            <div className="space-y-4">
              {QUIZ_QUESTIONS.map(q => {
                const selectedOpt = userAnswers[q.id];
                const isAnswered = selectedOpt !== undefined;
                const isCorrect = isAnswered && selectedOpt === q.correctIdx;

                return (
                  <div
                    key={q.id}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
                  >
                    <div className="font-semibold text-xs sm:text-sm text-slate-900 flex items-start gap-2">
                      <span className="w-5 h-5 rounded-full bg-[#17365D] text-white text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                        {q.id}
                      </span>
                      <span>{q.question}</span>
                    </div>

                    <div className="space-y-1.5 pl-7">
                      {q.options.map((opt, optIdx) => {
                        let optStyle = 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700';

                        if (selectedOpt === optIdx) {
                          if (optIdx === q.correctIdx) {
                            optStyle = 'bg-emerald-50 border-emerald-400 text-emerald-800 font-bold';
                          } else {
                            optStyle = 'bg-rose-50 border-rose-400 text-rose-800 font-bold';
                          }
                        } else if (isAnswered && optIdx === q.correctIdx) {
                          optStyle = 'bg-emerald-50 border-emerald-300 text-emerald-700 font-semibold';
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => handleAnswerQuiz(q.id, optIdx)}
                            className={`w-full text-left p-2.5 rounded-lg border text-xs transition-all flex items-center justify-between cursor-pointer ${optStyle}`}
                          >
                            <span>{opt}</span>
                            {selectedOpt === optIdx &&
                              (optIdx === q.correctIdx ? (
                                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                              ) : (
                                <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                              ))}
                          </button>
                        );
                      })}
                    </div>

                    {isAnswered && (
                      <div
                        className={`p-2.5 ml-7 rounded-lg text-[11px] leading-relaxed flex items-start gap-2 ${
                          isCorrect
                            ? 'bg-emerald-100/70 text-emerald-900 border border-emerald-200'
                            : 'bg-amber-100/70 text-amber-900 border border-amber-200'
                        }`}
                      >
                        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <div>
                          <strong>{isCorrect ? 'Certo! ' : 'Dica: '}</strong>
                          {q.explanation}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {Object.keys(userAnswers).length === QUIZ_QUESTIONS.length && quizScore === null && (
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleFinishQuiz}
                  className="px-4 py-2 bg-[#17365D] hover:bg-[#0D213A] text-white font-bold text-xs rounded-xl shadow cursor-pointer transition-all flex items-center gap-2"
                >
                  <Award className="w-4 h-4 text-sky-300" />
                  <span>Ver Resultado</span>
                </button>
              </div>
            )}

            {quizScore !== null && (
              <div className="p-4 rounded-xl bg-gradient-to-r from-[#17365D] to-[#0284C7] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-white/20">
                    <Award className="w-6 h-6 text-yellow-300" />
                  </div>
                  <div>
                    <div className="font-extrabold text-sm sm:text-base">
                      {quizScore === 3
                        ? 'Tudo certo! Você acertou as 3 perguntas.'
                        : `Você acertou ${quizScore} de 3 perguntas.`}
                    </div>
                    <div className="text-xs text-sky-100">
                      {quizScore === 3
                        ? 'Agora você já pode registrar entregas com autonomia.'
                        : 'Vale dar uma olhada nas dicas acima antes de começar.'}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('formulario')}
                  className="px-4 py-2 bg-white text-[#17365D] font-bold text-xs rounded-xl hover:bg-sky-50 shadow cursor-pointer transition-all"
                >
                  Ir para o Formulário
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ABA 5: HISTÓRICO E FILTROS */}
      {activeTab === 'gestao_tabela' && (
        <div className="space-y-4 animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <Search className="w-5 h-5 text-[#17365D]" />
              <span>Como consultar, filtrar e corrigir entregas antigas</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="p-2 w-fit rounded-lg bg-sky-100 text-[#17365D]">
                  <Layers className="w-4 h-4" />
                </div>
                <h4 className="font-bold text-xs text-slate-900">Ver uma ou várias unidades</h4>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  No Painel Administrativo, você pode marcar uma unidade por vez ou juntar EGSA, Millenium, Drino e Arcpira na mesma tabela e nos mesmos gráficos.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="p-2 w-fit rounded-lg bg-sky-100 text-[#17365D]">
                  <Calendar className="w-4 h-4" />
                </div>
                <h4 className="font-bold text-xs text-slate-900">Buscar por período, NF ou gás</h4>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Use os filtros para ver entregas de hoje, dos últimos 7, 15, 30 ou 90 dias, do mês atual ou pesquisar direto pelo número da Nota Fiscal e nome do conferente.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="p-2 w-fit rounded-lg bg-rose-100 text-rose-700">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <h4 className="font-bold text-xs text-slate-900">Editar ou excluir registros</h4>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Usuários administradores podem editar ou excluir qualquer recebimento na Tabela Analítica. Quando um registro é excluído, ele é apagado do banco de dados e não volta ao recarregar a página.
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => goToAdminSection('historico')}
                className="px-4 py-2 bg-[#17365D] hover:bg-[#0D213A] text-white font-semibold text-xs rounded-xl shadow transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <span>Abrir Tabela de Recebimentos</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ABA 6: PDF E EXCEL */}
      {activeTab === 'exportacao' && (
        <div className="space-y-4 animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <FileDown className="w-5 h-5 text-[#17365D]" />
              <span>Exportar planilhas Excel e relatórios PDF</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                  <span>Planilha Excel (.xlsx)</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Gera uma pasta com duas abas: a lista completa dos recebimentos filtrados (com empresa, data, hora, NF, código do gás, quantidades, setor, conferente e status) e uma segunda aba com o catálogo de gases e fatores de conversão. Já vem com filtros no cabeçalho e linhas congeladas.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200 space-y-2.5">
                <div className="flex items-center gap-2 text-[#17365D] font-bold text-xs">
                  <FileText className="w-4 h-4 text-[#17365D]" />
                  <span>Relatórios em PDF</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Você pode baixar o relatório geral em paisagem com o resumo dos filtros aplicados ou abrir qualquer entrega específica para gerar a ficha individual com campos de assinatura do conferente e do motorista.
                </p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="font-bold text-xs text-slate-800">
                  Quer guardar este guia para consulta ou impressão?
                </div>
                <div className="text-[11px] text-slate-500">
                  Baixe a versão em PDF com o passo a passo, tabela de gases e exemplos de conversão.
                </div>
              </div>
              <button
                type="button"
                onClick={handleExportPdf}
                disabled={isExportingPdf}
                className="px-3.5 py-2 bg-[#17365D] text-white font-semibold text-xs rounded-xl shadow-sm hover:bg-[#0D213A] transition-colors cursor-pointer flex items-center gap-1.5 shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar Guia em PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ABA 7: DÚVIDAS COMUNS */}
      {activeTab === 'faq' && (
        <div className="space-y-4 animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-[#17365D]" />
              <span>Dúvidas comuns do dia a dia</span>
            </h3>

            <div className="space-y-3">
              {[
                {
                  q: 'Quem precisa fazer login na plataforma?',
                  a: 'O formulário de recebimento é de acesso livre para agilizar a conferência no pátio. Apenas o Painel Administrativo (Dashboard, Tabela Analítica, Central de Controle, Onboarding e exportações) exige autenticação Master.'
                },
                {
                  q: 'Posso alterar a data ou o horário se a entrega aconteceu mais cedo?',
                  a: 'Sim. O formulário já traz a data de hoje e o horário atual preenchidos, mas você pode clicar nesses campos e ajustar quando necessário. O ícone verde ao lado mostra se o preenchimento está válido.'
                },
                {
                  q: 'O que acontece se eu clicar duas vezes sem querer em Salvar Recebimento?',
                  a: 'Enquanto o registro está sendo gravado no banco de dados, o botão fica bloqueado e o sistema evita criar lançamentos duplicados.'
                },
                {
                  q: 'Como corrigir ou apagar um recebimento lançado errado?',
                  a: 'Entre no Painel Administrativo com uma conta administradora, abra a Tabela Analítica e use os botões de editar (lápis) ou excluir (lixeira) na linha do registro.'
                },
                {
                  q: 'Consigo ver e exportar entregas de todas as empresas juntas?',
                  a: 'Sim. Na barra de filtros do Painel Administrativo, marque todas as unidades desejadas ao mesmo tempo e depois clique em Excel ou PDF.'
                }
              ].map((faq, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5"
                >
                  <h4 className="font-bold text-xs text-slate-900 flex items-start gap-2">
                    <span className="text-[#17365D] font-mono">P:</span>
                    <span>{faq.q}</span>
                  </h4>
                  <p className="text-xs text-slate-600 pl-5 leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Rodapé do Guia */}
      <div className="p-4 bg-slate-100 rounded-2xl border border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-[#17365D] shrink-0" />
          <span>
            Você pode voltar a este guia a qualquer momento pelo menu <strong>Onboarding</strong> dentro do Painel Administrativo.
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportPdf}
            className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 font-semibold text-xs rounded-xl shadow-sm hover:bg-slate-50 transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[#17365D]" />
            <span>Guia em PDF</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('formulario')}
            className="px-3.5 py-1.5 bg-[#17365D] text-white font-semibold text-xs rounded-xl shadow-sm hover:bg-[#0D213A] transition-colors cursor-pointer"
          >
            Iniciar Recebimento
          </button>
        </div>
      </div>
    </div>
  );
};
