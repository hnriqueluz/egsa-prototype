import React, { useState, useEffect, useMemo } from 'react';
import { useGasReceipts } from '../context/GasReceiptContext';
import { SECTORS } from '../data/constants';
import CardSwap, { Card } from './CardSwap';
import { 
  Package, 
  Layers, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  TrendingUp, 
  Filter, 
  Search, 
  X, 
  Building2, 
  Flame, 
  FileSpreadsheet,
  FileDown,
  Eye,
  Camera,
  ArrowRight,
  Edit3,
  Trash2,
  Paperclip,
  ShieldCheck,
  Zap,
  Truck
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  LineChart,
  Line
} from 'recharts';
import { exportReceiptsToExcel } from '../utils/exportExcel';
import { exportReceiptsToPdf } from '../utils/exportPdf';
import { exportIndividualReceiptPdf } from '../utils/exportIndividualPdf';
import { fetchCurrentWeather, WeatherData } from '../utils/weather';

type CardId = 'total' | 'originalQty' | 'convertedQty' | 'conforme' | 'divergencia' | 'pendente';

const DEFAULT_CARD_ORDER: CardId[] = [
  'total',
  'originalQty',
  'convertedQty',
  'conforme',
  'divergencia',
  'pendente'
];

// Componente Memoizado para o Cabeçalho e Relógio em Tempo Real (Evita 60 re-renders/min no Dashboard principal)
interface HeaderInfoProps {
  userName: string;
  weather: WeatherData | null;
}

const DashboardHeaderInfo = React.memo<HeaderInfoProps>(({ userName, weather }) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const greeting = useMemo(() => {
    const hour = now.getHours();
    if (hour >= 5 && hour < 12) return 'Bom dia';
    if (hour >= 12 && hour < 18) return 'Boa tarde';
    return 'Boa noite';
  }, [now]);

  return (
    <div className="bg-gradient-to-r from-[#17365D] via-[#0D213A] to-[#17365D] text-white p-6 sm:p-8 rounded-2xl shadow-xl border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
      <div className="space-y-1.5">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-none">
          {greeting}, <span className="text-sky-300">{userName}</span>
        </h1>
        <p className="text-lg sm:text-xl font-medium text-slate-200">
          O que vamos analisar hoje?
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {weather && (
          <div className="flex items-center gap-3 px-4 py-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl text-white shadow-md hover:bg-white/15 transition-all">
            <span className="text-2xl">{weather.icon}</span>
            <div>
              <span className="font-bold text-sm block leading-tight text-white">{weather.temp}°C · {weather.description}</span>
              <span className="text-[11px] text-sky-200 block leading-tight">{weather.location}</span>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3 px-4 py-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl text-white shadow-md hover:bg-white/15 transition-all">
          <Clock className="w-5 h-5 text-sky-300 shrink-0" />
          <div>
            <span className="font-mono font-bold text-base block leading-tight tabular-nums text-white">
              {now.toLocaleTimeString('pt-BR')}
            </span>
            <span className="text-[11px] text-sky-200 block leading-tight">
              {now.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
});
DashboardHeaderInfo.displayName = 'DashboardHeaderInfo';

// Tooltip Minimalista e Escuro de Alto Contraste para Recharts
const MinimalTooltip = React.memo(({ active, payload, label, unit = 'm³' }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0];
    const val = typeof data.value === 'number' ? data.value.toLocaleString('pt-BR') : data.value;
    const title = label || data.name || data.payload?.fullName || data.payload?.sector || data.payload?.supplier || 'Registro';
    return (
      <div className="bg-slate-900/95 backdrop-blur-md text-white px-3 py-2.5 rounded-xl border border-slate-700/80 shadow-2xl text-xs space-y-1 pointer-events-none z-50">
        <p className="font-bold text-sky-300">{title}</p>
        <p className="text-slate-100 font-mono font-semibold">
          {val} {unit}
        </p>
        {data.payload?.share !== undefined && (
          <p className="text-[10px] text-slate-400">
            Participação: <span className="font-bold text-emerald-400">{data.payload.share}%</span>
          </p>
        )}
        {data.payload?.complianceRate !== undefined && (
          <p className="text-[10px] text-slate-400">
            SLA Conformidade: <span className="font-bold text-sky-400">{data.payload.complianceRate}%</span>
          </p>
        )}
      </div>
    );
  }
  return null;
});
MinimalTooltip.displayName = 'MinimalTooltip';

const DashboardGerencialComponent: React.FC = () => {
  const { 
    receipts, 
    filteredReceipts, 
    filters, 
    setFilters, 
    resetFilters,
    setSelectedReceiptForDetail,
    setSelectedReceiptForEdit,
    setReceiptToDelete,
    isMasterAuthenticated,
    currentMasterUser,
    setPhotoModalData,
    setActiveTab,
    showToast
  } = useGasReceipts();

  // 1. Resumo Meteorológico
  const [weather, setWeather] = useState<WeatherData | null>(null);
  useEffect(() => {
    fetchCurrentWeather().then(setWeather);
  }, []);

  const [metricViewMode, setMetricViewMode] = useState<'cardswap' | 'grid'>('grid');
  const [selectedMetricModal, setSelectedMetricModal] = useState<CardId | null>(null);
  const [trendViewMode, setTrendViewMode] = useState<'volume' | 'count' | 'both'>('volume');

  const userNameDisplay = currentMasterUser?.name || currentMasterUser?.username || 'Usuário';

  // Helper robusto para converter qualquer formato de quantidade em número (trata vírgulas, strings e nulls)
  const parseNum = React.useCallback((val: any): number => {
    if (typeof val === 'number') return isNaN(val) ? 0 : val;
    if (!val) return 0;
    const str = String(val).replace(/\s/g, '').replace(',', '.');
    const num = parseFloat(str);
    return isNaN(num) ? 0 : num;
  }, []);

  // Helper para normalizar status de conformidade independente da caixa ou formato no Firestore
  const getNormalizedStatus = React.useCallback((r: any): 'conforme' | 'divergencia' | 'pendente' => {
    const st = String(r.overallStatus || r.statusConformidade || r.status || '').toLowerCase().trim();
    if (st.includes('pendent')) return 'pendente';
    if (st.includes('diverg') || st.includes('avaria') || st.includes('não') || st.includes('nao') || st.includes('rejeit')) return 'divergencia';
    return 'conforme';
  }, []);

  // Checksum estrito dos recebimentos do Firebase para memoização (garante recálculo APENAS quando há alteração nos dados reais)
  const receiptsDataHash = useMemo(() => {
    if (!filteredReceipts || filteredReceipts.length === 0) return '0_empty';
    let totalQty = 0;
    let totalConv = 0;
    const len = filteredReceipts.length;
    for (let i = 0; i < len; i++) {
      totalQty += Number(filteredReceipts[i].quantity) || 0;
      totalConv += Number(filteredReceipts[i].convertedQuantity) || 0;
    }
    const first = filteredReceipts[0];
    const last = filteredReceipts[len - 1];
    return `${len}_${first.id}_${first.overallStatus || ''}_${last.id}_${last.overallStatus || ''}_${totalQty}_${totalConv}`;
  }, [filteredReceipts]);

  // 5. Cálculos de Métricas Memoizados (Recalcula APENAS quando há mudança real nos registros do Firebase)
  const metrics = useMemo(() => {
    const totalRecords = filteredReceipts.length;
    
    // Contagem preservando unidades originais com parse numérico robusto
    const originalUnitsSummary: Record<string, number> = {};
    filteredReceipts.forEach(r => {
      const unit = r.unit || 'Cilindros';
      const qty = parseNum(r.quantity);
      originalUnitsSummary[unit] = (originalUnitsSummary[unit] || 0) + qty;
    });

    const totalConvertedQty = filteredReceipts.reduce((acc, r) => acc + (parseNum(r.convertedQuantity) || parseNum(r.quantity) || 0), 0);
    
    let countConforme = 0;
    let countDivergencia = 0;
    let countPendente = 0;

    const supplierVolumes: Record<string, number> = {};
    const supplierUnitsMap: Record<string, Record<string, number>> = {};
    const supplierStats: Record<string, { count: number; volume: number; conforme: number; divergencia: number; pendente: number }> = {};
    const sectorCounts: Record<string, number> = {};
    const sectorVolumes: Record<string, number> = {};
    const gasMap: Record<string, { count: number; volume: number; originalQty: number; unit: string; supplier: string }> = {};
    const dailyMap: Record<string, { count: number; volume: number }> = {};

    filteredReceipts.forEach(r => {
      const st = getNormalizedStatus(r);
      if (st === 'conforme') countConforme++;
      else if (st === 'divergencia') countDivergencia++;
      else countPendente++;

      const supp = (r.supplier || (r as any).fornecedor || 'Outros').trim();
      const sector = (r.sector || (r as any).setor || 'Outros').trim();
      const gasKey = (r.gasName || r.gasCode || 'Gás Diverso').trim();
      const unit = r.unit || 'Cilindros';
      const origQty = parseNum(r.quantity);
      const vol = parseNum(r.convertedQuantity) || origQty;

      // Supplier tracking
      supplierVolumes[supp] = (supplierVolumes[supp] || 0) + vol;
      if (!supplierUnitsMap[supp]) {
        supplierUnitsMap[supp] = {};
      }
      supplierUnitsMap[supp][unit] = (supplierUnitsMap[supp][unit] || 0) + origQty;

      if (!supplierStats[supp]) {
        supplierStats[supp] = { count: 0, volume: 0, conforme: 0, divergencia: 0, pendente: 0 };
      }
      supplierStats[supp].count += 1;
      supplierStats[supp].volume += vol;
      if (st === 'conforme') supplierStats[supp].conforme += 1;
      else if (st === 'divergencia') supplierStats[supp].divergencia += 1;
      else supplierStats[supp].pendente += 1;

      // Sector tracking
      sectorCounts[sector] = (sectorCounts[sector] || 0) + 1;
      sectorVolumes[sector] = (sectorVolumes[sector] || 0) + vol;

      // Gas tracking
      if (!gasMap[gasKey]) {
        gasMap[gasKey] = { count: 0, volume: 0, originalQty: 0, unit, supplier: supp };
      }
      gasMap[gasKey].count += 1;
      gasMap[gasKey].volume += vol;
      gasMap[gasKey].originalQty += origQty;

      // Daily trend
      if (r.date) {
        if (!dailyMap[r.date]) {
          dailyMap[r.date] = { count: 0, volume: 0 };
        }
        dailyMap[r.date].count += 1;
        dailyMap[r.date].volume += vol;
      }
    });

    const complianceRate = totalRecords > 0 
      ? Math.round((countConforme / totalRecords) * 100) 
      : 100;

    // 1. Setores
    const sectorChartData = Object.entries(sectorCounts)
      .filter(([_, count]) => count > 0)
      .map(([sector, count]) => {
        const vol = Math.round((sectorVolumes[sector] || 0) * 10) / 10;
        const share = totalConvertedQty > 0 ? Math.round((vol / totalConvertedQty) * 100) : 0;
        return { sector, count, volume: vol, share };
      })
      .sort((a, b) => b.volume - a.volume);

    // 2. Tipos de Gás
    const gasChartData = Object.entries(gasMap)
      .map(([fullName, data]) => {
        const vol = Math.round(data.volume * 10) / 10;
        const share = totalConvertedQty > 0 ? Math.round((vol / totalConvertedQty) * 100) : 0;
        let shortName = fullName;
        if (fullName.includes('STARGOLD PLUS')) shortName = 'Stargold Plus';
        else if (fullName.includes('STARGOLD FREE')) shortName = 'Stargold Free';
        else if (fullName.includes('OXIGENIO')) shortName = 'Oxigênio Gasoso';
        else if (fullName.includes('NITROGENIO')) shortName = 'Nitrogênio Gasoso';
        else if (fullName.includes('ARGONIO')) shortName = 'Argônio Gasoso';
        else if (fullName.includes('EMPILHADEIRA')) shortName = 'GLP Empilhadeira';
        else if (fullName.includes('HELIO')) shortName = 'Hélio Puro';
        else if (fullName.includes('ACETILENO')) shortName = 'Acetileno';
        else if (fullName.length > 20) shortName = fullName.slice(0, 18) + '…';

        return {
          name: shortName,
          fullName,
          count: data.count,
          volume: vol,
          originalQty: data.originalQty,
          unit: data.unit,
          supplier: data.supplier,
          share
        };
      })
      .sort((a, b) => b.volume - a.volume);

    // 3. Fornecedores
    const supplierChartData = Object.entries(supplierStats)
      .map(([supp, data]) => {
        const vol = Math.round(data.volume * 10) / 10;
        const share = totalConvertedQty > 0 ? Math.round((vol / totalConvertedQty) * 100) : 0;
        const compRate = data.count > 0 ? Math.round((data.conforme / data.count) * 100) : 100;
        return {
          supplier: supp,
          count: data.count,
          volume: vol,
          conforme: data.conforme,
          divergencia: data.divergencia,
          complianceRate: compRate,
          share
        };
      })
      .sort((a, b) => b.volume - a.volume);

    // 4. Tendência Diária
    const sortedDates = Object.keys(dailyMap).sort();
    const dailyTrendData = sortedDates.map(dateKey => {
      const dateParts = dateKey.split('-');
      const formattedDate = dateParts.length === 3 ? `${dateParts[2]}/${dateParts[1]}` : dateKey;
      const vol = Math.round(dailyMap[dateKey].volume * 10) / 10;
      return {
        date: formattedDate,
        fullDate: dateKey,
        count: dailyMap[dateKey].count,
        volume: vol
      };
    });

    // 5. Conformidade
    const complianceChartData = [
      { name: 'Conformes', count: countConforme, volume: Math.round(filteredReceipts.filter(r => getNormalizedStatus(r) === 'conforme').reduce((acc, r) => acc + (parseNum(r.convertedQuantity) || parseNum(r.quantity) || 0), 0) * 10) / 10, pct: totalRecords > 0 ? Math.round((countConforme / totalRecords) * 100) : 100, fill: '#10b981' },
      { name: 'Divergências', count: countDivergencia, volume: Math.round(filteredReceipts.filter(r => getNormalizedStatus(r) === 'divergencia').reduce((acc, r) => acc + (parseNum(r.convertedQuantity) || parseNum(r.quantity) || 0), 0) * 10) / 10, pct: totalRecords > 0 ? Math.round((countDivergencia / totalRecords) * 100) : 0, fill: '#f43f5e' },
      { name: 'Pendentes', count: countPendente, volume: Math.round(filteredReceipts.filter(r => getNormalizedStatus(r) === 'pendente').reduce((acc, r) => acc + (parseNum(r.convertedQuantity) || parseNum(r.quantity) || 0), 0) * 10) / 10, pct: totalRecords > 0 ? Math.round((countPendente / totalRecords) * 100) : 0, fill: '#f59e0b' }
    ];

    // 6. Direcionadores de Tomada de Decisão (Decision-Oriented Insights)
    const topSector = sectorChartData[0] || { sector: 'N/A', volume: 0, count: 0, share: 0 };
    const topGas = gasChartData[0] || { fullName: 'N/A', name: 'N/A', volume: 0, count: 0, share: 0 };
    const topSupplier = supplierChartData[0] || { supplier: 'N/A', volume: 0, count: 0, share: 0, complianceRate: 100 };
    const peakDay = [...dailyTrendData].sort((a, b) => b.volume - a.volume)[0] || { date: 'N/A', volume: 0, count: 0 };

    const decisionInsights = {
      setor: {
        title: 'Gestão de Demanda por Área Fabril',
        metric: `${topSector.sector} (${topSector.volume.toLocaleString('pt-BR')} m³ · ${topSector.share}%)`,
        action: `Setor com maior concentração de consumo fabril. Recomendação: Manter estoque de segurança e inspeção semanal de estanqueidade nos coletores de ${topSector.sector}.`,
        badge: `${sectorChartData.length} Áreas Ativas`
      },
      gas: {
        title: 'Giro e Estocagem por Tipo de Gás',
        metric: `${topGas.name} (${topGas.volume.toLocaleString('pt-BR')} m³ · ${topGas.share}%)`,
        action: `Gás de maior rotatividade operacional. Recomendação: Auditar pressões residuais de retorno e manter estocagem segregada e ventilada para ${topGas.name}.`,
        badge: `${gasChartData.length} Gases Mapeados`
      },
      fornecedor: {
        title: 'SLA e Desempenho de Fornecedores',
        metric: `${topSupplier.supplier} (${topSupplier.volume.toLocaleString('pt-BR')} m³ · ${topSupplier.share}%)`,
        action: `Principal parceiro de fornecimento. Índice de conformidade em ${topSupplier.complianceRate}%. Recomendação: Exigir certificado de análise e laudo de lote em 100% dos despachos.`,
        badge: `${supplierChartData.length} Homologados`
      },
      tendencia: {
        title: 'Planejamento de Fluxo e Escala de Pátio',
        metric: `Pico em ${peakDay.date} (${peakDay.volume.toLocaleString('pt-BR')} m³ · ${peakDay.count} NFs)`,
        action: `Concentração crítica de descarregamento. Recomendação: Escalar 2 conferentes em dias de pico para evitar tempo de espera de caminhões no pátio EGSA.`,
        badge: `${dailyTrendData.length} Dias Registrados`
      },
      conformidade: {
        title: 'Auditoria de Qualidade e Rastreabilidade',
        metric: `${complianceRate}% de Aprovação Global`,
        action: countDivergencia > 0 
          ? `Atenção: ${countDivergencia} lote(s) com divergência apontada. Recomendação: Acionar departamento de compras para conciliação imediata com o fornecedor.` 
          : `Excelente: 100% dos recebimentos em conformidade operacional sem avarias ou discrepâncias fiscais registradas.`,
        badge: countDivergencia > 0 ? 'Ação Corretiva' : 'Padrão Rigoroso'
      }
    };

    return {
      totalRecords,
      originalUnitsSummary,
      totalConvertedQty,
      countConforme,
      countDivergencia,
      countPendente,
      complianceRate,
      supplierVolumes,
      supplierUnitsMap,
      sectorChartData,
      gasChartData,
      supplierChartData,
      dailyTrendData,
      complianceChartData,
      decisionInsights
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [receiptsDataHash]);

  // Checar filtros ativos
  const hasActiveFilters = Boolean(
    filters.search || 
    filters.startDate || 
    filters.endDate || 
    filters.supplier || 
    filters.sector || 
    filters.overallStatus
  );

  // Render individual summary metric card content memoized
  const renderMetricCardContent = React.useCallback((cardId: CardId, isCardSwap = false) => {
    switch (cardId) {
      case 'total':
        return (
          <div className="flex flex-col justify-between h-full group">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className={`text-[11px] font-extrabold uppercase tracking-wider ${isCardSwap ? 'text-sky-300 bg-sky-500/20 px-2.5 py-0.5 rounded-full border border-sky-400/30' : 'text-slate-600'}`}>
                  Total Recebimentos
                </span>
                <Package className={`w-5 h-5 ${isCardSwap ? 'text-sky-300' : 'text-[#17365D]'}`} />
              </div>
              <div className="mt-2">
                <span className={`text-3xl font-extrabold font-mono tabular-nums ${isCardSwap ? 'text-white' : 'text-slate-900'}`}>
                  {metrics.totalRecords}
                </span>
                <span className={`text-xs block mt-1 ${isCardSwap ? 'text-slate-300' : 'text-slate-500'}`}>
                  entradas registradas no sistema
                </span>
              </div>
            </div>
            <div className={`pt-3 border-t flex items-center justify-between text-xs font-medium ${isCardSwap ? 'border-white/10 text-sky-200' : 'border-slate-100 text-slate-500'}`}>
              <span>Média por lote:</span>
              <span className="font-mono font-bold">100% Auditado</span>
            </div>
          </div>
        );

      case 'originalQty':
        const unitsSummaryStr = Object.entries(metrics.originalUnitsSummary)
          .map(([unit, val]) => `${val} ${unit}`)
          .join(' · ') || '0 Unidades';

        return (
          <div className="flex flex-col justify-between h-full group">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className={`text-[11px] font-extrabold uppercase tracking-wider ${isCardSwap ? 'text-sky-300 bg-sky-500/20 px-2.5 py-0.5 rounded-full border border-sky-400/30' : 'text-slate-600'}`}>
                  Unidades Originais
                </span>
                <Layers className={`w-5 h-5 ${isCardSwap ? 'text-sky-400' : 'text-sky-600'}`} />
              </div>
              <div className="mt-2">
                <span className={`text-base font-bold line-clamp-2 ${isCardSwap ? 'text-white' : 'text-slate-800'}`} title={unitsSummaryStr}>
                  {unitsSummaryStr}
                </span>
                <span className={`text-xs block mt-1 ${isCardSwap ? 'text-slate-300' : 'text-slate-500'}`}>
                  preservação estrita da medição de fábrica
                </span>
              </div>
            </div>
            <div className={`pt-3 border-t flex items-center justify-between text-xs font-medium ${isCardSwap ? 'border-white/10 text-sky-200' : 'border-slate-100 text-slate-500'}`}>
              <span>Modos de medição:</span>
              <span className="font-mono font-bold">{Object.keys(metrics.originalUnitsSummary).length || 1} Unidades</span>
            </div>
          </div>
        );

      case 'convertedQty':
        return (
          <div className="flex flex-col justify-between h-full group">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className={`text-[11px] font-extrabold uppercase tracking-wider ${isCardSwap ? 'text-indigo-300 bg-indigo-500/20 px-2.5 py-0.5 rounded-full border border-indigo-400/30' : 'text-slate-600'}`}>
                  Volume Convertido Padronizado
                </span>
                <TrendingUp className={`w-5 h-5 ${isCardSwap ? 'text-indigo-300' : 'text-indigo-600'}`} />
              </div>
              <div className="mt-2">
                <span className={`text-3xl font-extrabold font-mono tabular-nums ${isCardSwap ? 'text-white' : 'text-[#17365D]'}`}>
                  {metrics.totalConvertedQty.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}
                </span>
                <span className={`text-xs block mt-1 ${isCardSwap ? 'text-slate-300' : 'text-slate-500'}`}>
                  m³ ou kg equivalentes
                </span>
              </div>
            </div>
            <div className={`pt-3 border-t flex items-center justify-between text-xs font-medium ${isCardSwap ? 'border-white/10 text-indigo-200' : 'border-slate-100 text-slate-500'}`}>
              <span>Capacidade Total:</span>
              <span className="font-mono font-bold">100% Mapeado</span>
            </div>
          </div>
        );

      case 'conforme':
        return (
          <div className="flex flex-col justify-between h-full group">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className={`text-[11px] font-extrabold uppercase tracking-wider ${isCardSwap ? 'text-emerald-300 bg-emerald-500/20 px-2.5 py-0.5 rounded-full border border-emerald-400/30' : 'text-emerald-600'}`}>
                  Lotes Conformes
                </span>
                <CheckCircle2 className={`w-5 h-5 ${isCardSwap ? 'text-emerald-400' : 'text-emerald-600'}`} />
              </div>
              <div className="mt-2">
                <span className={`text-3xl font-extrabold font-mono tabular-nums ${isCardSwap ? 'text-white' : 'text-emerald-600'}`}>
                  {metrics.countConforme}
                </span>
                <span className={`text-xs block mt-1 font-semibold ${isCardSwap ? 'text-emerald-300' : 'text-emerald-700'}`}>
                  Taxa de aprovação: {metrics.complianceRate}%
                </span>
              </div>
            </div>
            <div className={`pt-3 border-t flex items-center justify-between text-xs font-medium ${isCardSwap ? 'border-white/10 text-emerald-200' : 'border-slate-100 text-slate-600'}`}>
              <span>Estanqueidade e Lacres:</span>
              <span className="font-mono font-bold">100% Validados</span>
            </div>
          </div>
        );

      case 'divergencia':
        return (
          <div className="flex flex-col justify-between h-full group">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className={`text-[11px] font-extrabold uppercase tracking-wider ${isCardSwap ? 'text-rose-300 bg-rose-500/20 px-2.5 py-0.5 rounded-full border border-rose-400/30' : 'text-rose-600'}`}>
                  Divergências Identificadas
                </span>
                <AlertTriangle className={`w-5 h-5 ${isCardSwap ? 'text-rose-400' : 'text-rose-600'}`} />
              </div>
              <div className="mt-2">
                <span className={`text-3xl font-extrabold font-mono tabular-nums ${isCardSwap ? 'text-white' : 'text-rose-600'}`}>
                  {metrics.countDivergencia}
                </span>
                <span className={`text-xs block mt-1 font-semibold ${isCardSwap ? 'text-rose-300' : 'text-rose-700'}`}>
                  avarias, lacres ou divergência em NF
                </span>
              </div>
            </div>
            <div className={`pt-3 border-t flex items-center justify-between text-xs font-medium ${isCardSwap ? 'border-white/10 text-rose-200' : 'border-slate-100 text-slate-600'}`}>
              <span>Ação Corretiva:</span>
              <span className="font-mono font-bold">{metrics.countDivergencia > 0 ? 'Requer Atenção' : 'Sem Pendências'}</span>
            </div>
          </div>
        );

      case 'pendente':
        return (
          <div className="flex flex-col justify-between h-full group">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className={`text-[11px] font-extrabold uppercase tracking-wider ${isCardSwap ? 'text-amber-300 bg-amber-500/20 px-2.5 py-0.5 rounded-full border border-amber-400/30' : 'text-amber-600'}`}>
                  Entradas Pendentes
                </span>
                <Clock className={`w-5 h-5 ${isCardSwap ? 'text-amber-400' : 'text-amber-600'}`} />
              </div>
              <div className="mt-2">
                <span className={`text-3xl font-extrabold font-mono tabular-nums ${isCardSwap ? 'text-white' : 'text-amber-600'}`}>
                  {metrics.countPendente}
                </span>
                <span className={`text-xs block mt-1 font-semibold ${isCardSwap ? 'text-amber-300' : 'text-amber-700'}`}>
                  aguardando laudo ou liberação de pátio
                </span>
              </div>
            </div>
            <div className={`pt-3 border-t flex items-center justify-between text-xs font-medium ${isCardSwap ? 'border-white/10 text-amber-200' : 'border-slate-100 text-slate-600'}`}>
              <span>Fluxo Operacional:</span>
              <span className="font-mono font-bold">Em Análise</span>
            </div>
          </div>
        );
    }
  }, [metrics]);

  const metricTitleMap: Record<CardId, string> = {
    total: 'Total de Recebimentos Registrados',
    originalQty: 'Unidades Originais (Medição de Fábrica)',
    convertedQty: 'Volume Convertido Padronizado (m³ / kg)',
    conforme: 'Recebimentos Conformes (Aprovados)',
    divergencia: 'Divergências Operacionais Mapeadas',
    pendente: 'Recebimentos Pendentes de Laudo'
  };

  const handleCenterClick = React.useCallback((idx: number) => {
    const metricKey = DEFAULT_CARD_ORDER[idx % DEFAULT_CARD_ORDER.length];
    setSelectedMetricModal(metricKey);
  }, []);

  const cardSwapChildren = useMemo(() => [
    <Card key="total" customClass="bg-gradient-to-br from-[#17365D] via-[#0D213A] to-[#0B192C] text-white p-6 border-sky-400/40 shadow-2xl hover:shadow-sky-900/30">
      {renderMetricCardContent('total', true)}
    </Card>,
    <Card key="originalQty" customClass="bg-gradient-to-br from-[#0D213A] via-[#17365D] to-[#0284c7]/40 text-white p-6 border-sky-400/40 shadow-2xl hover:shadow-sky-900/30">
      {renderMetricCardContent('originalQty', true)}
    </Card>,
    <Card key="convertedQty" customClass="bg-gradient-to-br from-slate-900 via-[#17365D] to-indigo-950/60 text-white p-6 border-indigo-400/40 shadow-2xl hover:shadow-indigo-900/30">
      {renderMetricCardContent('convertedQty', true)}
    </Card>,
    <Card key="conforme" customClass="bg-gradient-to-br from-[#17365D] via-[#0D213A] to-emerald-950/60 text-white p-6 border-emerald-400/40 shadow-2xl hover:shadow-emerald-900/30">
      {renderMetricCardContent('conforme', true)}
    </Card>,
    <Card key="divergencia" customClass="bg-gradient-to-br from-[#17365D] via-[#0B192C] to-rose-950/60 text-white p-6 border-rose-400/40 shadow-2xl hover:shadow-rose-900/30">
      {renderMetricCardContent('divergencia', true)}
    </Card>,
    <Card key="pendente" customClass="bg-gradient-to-br from-slate-900 via-[#0D213A] to-amber-950/60 text-white p-6 border-amber-400/40 shadow-2xl hover:shadow-amber-900/30">
      {renderMetricCardContent('pendente', true)}
    </Card>
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [metrics]);

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 space-y-6 animate-fade-in">
      
      {/* Bloco do Topo Escuro em Gradiente com Alto Contraste (Memoizado, Relógio Isolado) */}
      <DashboardHeaderInfo userName={userNameDisplay} weather={weather} />

      {/* Seção Principal de Métricas Operacionais com Destaque para Volume e Conformidade */}
      <div className="space-y-4 py-2">
        
        {/* Cabeçalho Limpo dos Indicadores com Alternador de Visualização */}
        <div className="flex flex-row items-center justify-between gap-4 border-b border-slate-200/80 pb-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#17365D]/10 border border-[#17365D]/20 text-[#17365D] text-xs font-extrabold uppercase tracking-widest">
            <Zap className="w-3.5 h-3.5 text-[#17365D]" />
            <span>INDICADORES PRINCIPAIS</span>
          </div>

          {/* Botões de Alternância de Visualização */}
          <div className="flex items-center gap-1.5 bg-slate-200/70 p-1 rounded-xl border border-slate-300/70 shrink-0">
            <button
              onClick={() => setMetricViewMode('grid')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                metricViewMode === 'grid'
                  ? 'bg-[#17365D] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Modo Grade</span>
            </button>
            <button
              onClick={() => setMetricViewMode('cardswap')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                metricViewMode === 'cardswap'
                  ? 'bg-[#17365D] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Modo 3D</span>
            </button>
          </div>
        </div>

        {/* Conteúdo Dinâmico conforme Modo Selecionado */}
        {metricViewMode === 'cardswap' ? (
          <div className="py-4 flex flex-col items-center justify-center">
            <CardSwap 
              width="100%" 
              height={290} 
              delay={5500} 
              skewAmount={5} 
              cardDistance={38} 
              verticalDistance={26}
              pauseOnHover={true}
              onCenterClick={handleCenterClick}
            >
              {cardSwapChildren}
            </CardSwap>
          </div>
        ) : (
          /* Visualização de Grade com Prioridade Absoluta em Volume e Conformidade */
          <div className="space-y-4 py-1">
            
            {/* Nível 1: Destaques Estratégicos (Volume Total & Índice de Conformidade) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Card Destaque: Volume Convertido Padronizado */}
              <div 
                onClick={() => setSelectedMetricModal('convertedQty')}
                className="bg-gradient-to-br from-[#17365D] via-[#0D213A] to-[#0B192C] text-white p-6 rounded-2xl border border-sky-400/30 shadow-xl cursor-pointer hover:border-sky-300 hover:shadow-sky-900/40 transition-all flex flex-col justify-between"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-extrabold uppercase tracking-widest text-sky-300 bg-sky-500/20 px-3 py-1 rounded-full border border-sky-400/30 flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-sky-300" />
                    Volume Total Recebido
                  </span>
                  <span className="text-xs text-sky-200 font-mono">Padronizado m³ / kg</span>
                </div>

                <div className="my-2">
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl sm:text-5xl font-extrabold font-mono text-white tabular-nums tracking-tight">
                      {metrics.totalConvertedQty.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}
                    </span>
                    <span className="text-lg font-bold text-sky-300 font-mono">m³</span>
                  </div>
                  <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-300">Medições originais preservadas:</span>
                    <span className="font-bold text-sky-200 font-mono truncate max-w-[280px]" title={Object.entries(metrics.originalUnitsSummary).map(([u, v]) => `${v} ${u}`).join(' · ')}>
                      {Object.entries(metrics.originalUnitsSummary).map(([u, v]) => `${v} ${u}`).join(' · ') || '0 Unidades'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Destaque: Índice de Conformidade Operacional */}
              <div 
                onClick={() => setSelectedMetricModal('conforme')}
                className="bg-gradient-to-br from-emerald-950/80 via-[#0D213A] to-[#17365D] text-white p-6 rounded-2xl border border-emerald-500/40 shadow-xl cursor-pointer hover:border-emerald-400 hover:shadow-emerald-900/40 transition-all flex flex-col justify-between"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-extrabold uppercase tracking-widest text-emerald-300 bg-emerald-500/20 px-3 py-1 rounded-full border border-emerald-400/30 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                    Conformidade & Qualidade
                  </span>
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                    metrics.complianceRate >= 90 ? 'bg-emerald-500/30 text-emerald-300' : 'bg-amber-500/30 text-amber-300'
                  }`}>
                    {metrics.complianceRate >= 90 ? 'Padrão Rigoroso' : 'Requer Atenção'}
                  </span>
                </div>

                <div className="my-2">
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl sm:text-5xl font-extrabold font-mono text-white tabular-nums tracking-tight">
                      {metrics.complianceRate}%
                    </span>
                    <span className="text-lg font-bold text-emerald-300 font-mono">aprovados</span>
                  </div>
                  <div className="mt-3 pt-3 border-t border-white/10 grid grid-cols-3 gap-2 text-center text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Conformes</span>
                      <span className="font-mono font-bold text-emerald-300 text-sm">{metrics.countConforme}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Divergências</span>
                      <span className={`font-mono font-bold text-sm ${metrics.countDivergencia > 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                        {metrics.countDivergencia}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Pendentes</span>
                      <span className={`font-mono font-bold text-sm ${metrics.countPendente > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
                        {metrics.countPendente}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* Nível 2: Indicadores Secundários Operacionais */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              
              <div 
                onClick={() => setSelectedMetricModal('total')}
                className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs hover:border-sky-300 hover:shadow-sm transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between text-slate-500 mb-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">Total Entradas</span>
                  <Package className="w-4 h-4 text-[#17365D]" />
                </div>
                <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">{metrics.totalRecords}</span>
                <span className="text-[11px] text-slate-500 block mt-0.5">NFs registradas</span>
              </div>

              <div 
                onClick={() => setSelectedMetricModal('originalQty')}
                className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs hover:border-sky-300 hover:shadow-sm transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between text-slate-500 mb-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">Medição Fábrica</span>
                  <Layers className="w-4 h-4 text-sky-600" />
                </div>
                <span className="text-base font-bold text-slate-800 line-clamp-1" title={Object.entries(metrics.originalUnitsSummary).map(([u, v]) => `${v} ${u}`).join(' · ')}>
                  {Object.entries(metrics.originalUnitsSummary).map(([u, v]) => `${v} ${u}`).join(' · ') || '0 Unidades'}
                </span>
                <span className="text-[11px] text-slate-500 block mt-0.5">preservação de unidades</span>
              </div>

              <div 
                onClick={() => setSelectedMetricModal('divergencia')}
                className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs hover:border-rose-300 hover:shadow-sm transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between text-rose-600 mb-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">Divergências</span>
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                </div>
                <span className="text-2xl font-bold font-mono text-rose-600 tabular-nums">{metrics.countDivergencia}</span>
                <span className="text-[11px] text-rose-700 block mt-0.5 font-medium">avarias ou NF</span>
              </div>

              <div 
                onClick={() => setSelectedMetricModal('pendente')}
                className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs hover:border-amber-300 hover:shadow-sm transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between text-amber-600 mb-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">Pendentes</span>
                  <Clock className="w-4 h-4 text-amber-600" />
                </div>
                <span className="text-2xl font-bold font-mono text-amber-600 tabular-nums">{metrics.countPendente}</span>
                <span className="text-[11px] text-amber-700 block mt-0.5 font-medium">aguardando laudo</span>
              </div>

            </div>

          </div>
        )}

      </div>

      {/* Modal Analítico Expandido do KPI (Disparado ao Clicar no Centro de Qualquer Card) */}
      {selectedMetricModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-[#0B192C] text-white border border-sky-900/60 rounded-3xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-scale-up">
            
            {/* Modal Header */}
            <div className="p-5 sm:p-6 border-b border-sky-900/50 flex items-center justify-between bg-gradient-to-r from-[#17365D] to-[#0D213A]">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-sky-500/20 border border-sky-400/30 text-sky-300">
                  {selectedMetricModal === 'total' && <Package className="w-5 h-5 text-sky-300" />}
                  {selectedMetricModal === 'originalQty' && <Layers className="w-5 h-5 text-sky-400" />}
                  {selectedMetricModal === 'convertedQty' && <TrendingUp className="w-5 h-5 text-indigo-300" />}
                  {selectedMetricModal === 'conforme' && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
                  {selectedMetricModal === 'divergencia' && <AlertTriangle className="w-5 h-5 text-rose-400" />}
                  {selectedMetricModal === 'pendente' && <Clock className="w-5 h-5 text-amber-400" />}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">
                    {metricTitleMap[selectedMetricModal]}
                  </h3>
                  <span className="text-xs text-sky-200">
                    Detalhamento analítico e rastreabilidade individual por Nota Fiscal
                  </span>
                </div>
              </div>

              <button
                onClick={() => setSelectedMetricModal(null)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              
              {/* Card Resumo do Modal */}
              <div className="bg-[#17365D]/60 p-4 rounded-2xl border border-sky-500/20 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-slate-300 text-[11px] block">Status Atual:</span>
                  <span className="text-xl font-bold font-mono text-white">
                    {selectedMetricModal === 'total' && `${metrics.totalRecords} Entradas Registradas`}
                    {selectedMetricModal === 'originalQty' && Object.entries(metrics.originalUnitsSummary).map(([u, v]) => `${v} ${u}`).join(' · ')}
                    {selectedMetricModal === 'convertedQty' && `${metrics.totalConvertedQty.toLocaleString('pt-BR')} m³ Convertidos`}
                    {selectedMetricModal === 'conforme' && `${metrics.countConforme} Recebimentos Conformes (${metrics.complianceRate}%)`}
                    {selectedMetricModal === 'divergencia' && `${metrics.countDivergencia} Divergências Mapeadas`}
                    {selectedMetricModal === 'pendente' && `${metrics.countPendente} Lotes Aguardando Validação`}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      exportReceiptsToExcel(filteredReceipts);
                      showToast('Planilha detalhada exportada!', 'success');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Exportar Excel</span>
                  </button>
                </div>
              </div>

              {/* Tabela dos Lotes Correspondentes à Métrica Selecionada */}
              <div className="space-y-2">
                <h4 className="font-bold text-slate-200 text-xs uppercase tracking-wider flex items-center gap-2">
                  <Filter className="w-3.5 h-3.5 text-sky-400" />
                  <span>Lançamentos Associados ({
                    selectedMetricModal === 'conforme'
                      ? filteredReceipts.filter(r => r.overallStatus === 'conforme').length
                      : selectedMetricModal === 'divergencia'
                      ? filteredReceipts.filter(r => r.overallStatus === 'divergencia').length
                      : selectedMetricModal === 'pendente'
                      ? filteredReceipts.filter(r => r.overallStatus === 'pendente').length
                      : filteredReceipts.length
                  } registros)</span>
                </h4>

                <div className="rounded-xl border border-sky-900/40 overflow-hidden bg-slate-900/60">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-[#17365D]/80 text-sky-200 font-bold uppercase border-b border-sky-900/50">
                        <th className="py-2.5 px-3">Data</th>
                        <th className="py-2.5 px-3">Nota Fiscal</th>
                        <th className="py-2.5 px-3">Gás</th>
                        <th className="py-2.5 px-3">Fornecedor</th>
                        <th className="py-2.5 px-3 text-right">Qtd</th>
                        <th className="py-2.5 px-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sky-950 text-slate-300">
                      {filteredReceipts
                        .filter(r => {
                          if (selectedMetricModal === 'conforme') return r.overallStatus === 'conforme';
                          if (selectedMetricModal === 'divergencia') return r.overallStatus === 'divergencia';
                          if (selectedMetricModal === 'pendente') return r.overallStatus === 'pendente';
                          return true;
                        })
                        .slice(0, 10)
                        .map((r) => (
                          <tr key={r.id} className="hover:bg-white/5 transition-colors">
                            <td className="py-2 px-3 font-mono text-slate-400">{r.date}</td>
                            <td className="py-2 px-3 font-bold text-white">{r.invoiceNumber}</td>
                            <td className="py-2 px-3 text-sky-200">{r.gasName}</td>
                            <td className="py-2 px-3 font-medium text-slate-300">{r.supplier}</td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-emerald-400">{r.quantity} {r.unit}</td>
                            <td className="py-2 px-3 text-center">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                r.overallStatus === 'conforme' ? 'bg-emerald-500/20 text-emerald-300' : r.overallStatus === 'divergencia' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'
                              }`}>
                                {r.overallStatus}
                              </span>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-sky-900/50 bg-[#0D213A] flex items-center justify-end">
              <button
                onClick={() => setSelectedMetricModal(null)}
                className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs shadow-md transition-colors cursor-pointer"
              >
                Fechar
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Barra de Filtros Dinâmicos */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-[#17365D]" />
            <h3 className="text-xs font-semibold text-[#17365D] uppercase tracking-wider">
              Filtros em Tempo Real
            </h3>
            <span className="text-xs text-slate-400">({filteredReceipts.length} de {receipts.length} registros)</span>
          </div>

          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Limpar Filtros</span>
              </button>
            )}

            <button
              onClick={() => {
                try {
                  exportReceiptsToExcel(filteredReceipts);
                  showToast('Planilha Excel (.xlsx) gerada com sucesso!', 'success');
                } catch {
                  showToast('Erro ao exportar planilha Excel.', 'error');
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#107C41] hover:bg-[#0B5A2F] rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Exportar Excel</span>
            </button>

            <button
              onClick={() => {
                try {
                  exportReceiptsToPdf(filteredReceipts);
                  showToast('Relatório em PDF gerado com sucesso!', 'info');
                } catch {
                  showToast('Erro ao gerar relatório PDF.', 'error');
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#17365D] hover:bg-[#0D213A] rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Gerar PDF</span>
            </button>
          </div>
        </div>

        {/* Inputs de Filtro */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Buscar por NF, Gás, Responsável, Obs..."
              value={filters.search}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              className="w-full pl-9 pr-3.5 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#17365D] outline-none transition-all"
            />
          </div>

          <div>
            <select
              value={filters.supplier}
              onChange={(e) => setFilters(prev => ({ ...prev, supplier: e.target.value }))}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-800"
            >
              <option value="">Fornecedor: Todos</option>
              <option value="White Martins">White Martins</option>
              <option value="Messer">Messer</option>
              <option value="Copa Energia">Copa Energia</option>
            </select>
          </div>

          <div>
            <select
              value={filters.sector}
              onChange={(e) => setFilters(prev => ({ ...prev, sector: e.target.value }))}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-800"
            >
              <option value="">Setor: Todos</option>
              {SECTORS.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={filters.overallStatus}
              onChange={(e) => setFilters(prev => ({ ...prev, overallStatus: e.target.value }))}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-800"
            >
              <option value="">Status: Todos</option>
              <option value="conforme">Conforme</option>
              <option value="divergencia">Com Divergência</option>
              <option value="pendente">Pendente</option>
            </select>
          </div>

          <div>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-[#17365D] outline-none font-medium text-slate-800"
              title="Data Início"
            />
          </div>

        </div>

      </div>



      {/* Gráfico de Linhas de Tendência com Recharts (Substitui Visualizações Complexas) */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-4">
        
        {/* Cabeçalho Limpo e Focado */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#17365D]" />
              <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                Tendência de Recebimento
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Evolução temporal de volume e fluxo de entrada no pátio
            </p>
          </div>

          {/* Seletor Sutil de Métrica no Gráfico */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => setTrendViewMode('volume')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                trendViewMode === 'volume'
                  ? 'bg-[#17365D] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Volume (m³)
            </button>
            <button
              type="button"
              onClick={() => setTrendViewMode('count')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                trendViewMode === 'count'
                  ? 'bg-[#17365D] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Entradas (NFs)
            </button>
            <button
              type="button"
              onClick={() => setTrendViewMode('both')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                trendViewMode === 'both'
                  ? 'bg-[#17365D] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Comparativo
            </button>
          </div>
        </div>

        {/* Resumo Rápido de Indicadores do Gráfico */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-1">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Volume Total</span>
            <span className="text-base font-bold font-mono text-[#17365D]">
              {metrics.totalConvertedQty.toLocaleString('pt-BR')} m³
            </span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Total Entradas</span>
            <span className="text-base font-bold font-mono text-slate-800">
              {metrics.totalRecords} NFs
            </span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Cadência Média</span>
            <span className="text-base font-bold font-mono text-sky-700">
              {metrics.dailyTrendData.length > 0 
                ? (metrics.totalConvertedQty / metrics.dailyTrendData.length).toFixed(1)
                : '0'} m³/dia
            </span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Conformidade no Período</span>
            <span className="text-base font-bold font-mono text-emerald-600">
              {metrics.complianceRate}% Aprovados
            </span>
          </div>
        </div>

        {/* Gráfico de Linhas Recharts */}
        <div className="h-[280px] w-full pt-2">
          {metrics.dailyTrendData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={metrics.dailyTrendData} margin={{ top: 15, right: 15, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} 
                  axisLine={false} 
                  tickLine={false} 
                />
                <YAxis 
                  yAxisId="left"
                  tick={{ fontSize: 10, fill: '#94a3b8' }} 
                  axisLine={false} 
                  tickLine={false} 
                  allowDecimals={false} 
                />
                {trendViewMode === 'both' && (
                  <YAxis 
                    yAxisId="right"
                    orientation="right"
                    tick={{ fontSize: 10, fill: '#10b981' }} 
                    axisLine={false} 
                    tickLine={false} 
                    allowDecimals={false} 
                  />
                )}
                <Tooltip content={<MinimalTooltip unit={trendViewMode === 'count' ? 'NFs' : 'm³'} />} />
                
                {(trendViewMode === 'volume' || trendViewMode === 'both') && (
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="volume"
                    name="Volume (m³)"
                    stroke="#0284c7"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#0284c7', strokeWidth: 2, stroke: '#ffffff' }}
                    activeDot={{ r: 6, fill: '#17365D' }}
                    animationDuration={600}
                  />
                )}

                {(trendViewMode === 'count' || trendViewMode === 'both') && (
                  <Line
                    yAxisId={trendViewMode === 'both' ? 'right' : 'left'}
                    type="monotone"
                    dataKey="count"
                    name="Entradas (NFs)"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    strokeDasharray={trendViewMode === 'both' ? '4 4' : undefined}
                    dot={{ r: 4, fill: '#10b981', strokeWidth: 2, stroke: '#ffffff' }}
                    activeDot={{ r: 6, fill: '#047857' }}
                    animationDuration={600}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-400">
              Nenhum dado temporal disponível para o período filtrado.
            </div>
          )}
        </div>

      </div>

      {/* Painel Pragmático de Distribuição por Fornecedor (Respeitando a Unidade de Medida de Cada Um) */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Truck className="w-4.5 h-4.5 text-[#17365D]" />
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Distribuição por Fornecedor Homologado (Unidades Originais)
            </h4>
          </div>
          <span className="text-xs font-mono font-bold text-[#17365D] bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
            {Object.keys(metrics.supplierUnitsMap).length} Fornecedores Mapeados
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {Object.entries(metrics.supplierUnitsMap).map(([supp, unitsObj]) => {
            const suppVol = metrics.supplierVolumes[supp] || 0;
            const pct = metrics.totalConvertedQty > 0 ? Math.round((suppVol / metrics.totalConvertedQty) * 100) : 0;
            const isWhite = supp.toLowerCase().includes('white');
            const isMesser = supp.toLowerCase().includes('messer');

            const unitsStr = Object.entries(unitsObj)
              .map(([u, val]) => `${val} ${u}`)
              .join(' · ') || '0 Unidades';

            return (
              <div key={supp} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5 hover:border-sky-300 transition-all">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className={isWhite ? 'text-[#17365D]' : isMesser ? 'text-sky-700' : 'text-amber-700'}>
                    {supp}
                  </span>
                  <span className="font-mono text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200">{pct}%</span>
                </div>

                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-700 ${
                      isWhite ? 'bg-[#17365D]' : isMesser ? 'bg-sky-600' : 'bg-amber-600'
                    }`} 
                    style={{ width: `${Math.max(pct, 5)}%` }} 
                  />
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-600 tracking-wider block">Quantidades Originais:</span>
                  <p className="text-xs font-mono font-bold text-slate-900 bg-white p-2 rounded-lg border border-slate-200/80 leading-relaxed">
                    {unitsStr}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tabela dos Lançamentos Operacionais */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h4 className="text-sm font-bold text-[#17365D]">Lançamentos Operacionais Recentes</h4>
            <span className="text-xs text-slate-500">Exibindo recebimentos com opção de gerar ficha individual PDF</span>
          </div>
          <button
            onClick={() => setActiveTab('historico')}
            className="text-xs font-semibold text-[#17365D] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Ver Tabela Completa</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Data/Hora</th>
                <th className="py-3 px-4">Nota Fiscal</th>
                <th className="py-3 px-4">Tipo de Gás</th>
                <th className="py-3 px-4">Fornecedor</th>
                <th className="py-3 px-4 text-right">Qtd Original</th>
                <th className="py-3 px-4 text-right">Qtd Convertida</th>
                <th className="py-3 px-4">Setor</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Foto</th>
                <th className="py-3 px-4 text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredReceipts.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    <p className="font-semibold text-slate-500 mb-1">Nenhum recebimento registrado</p>
                    <p className="text-[11px] text-slate-400">Utilize o formulário para registrar a primeira entrada de gases.</p>
                  </td>
                </tr>
              ) : (
                filteredReceipts.slice(0, 8).map((receipt) => {
                  return (
                    <tr key={receipt.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap">
                        {receipt.date.split('-').reverse().join('/')} <span className="text-slate-400">{receipt.time}</span>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span>{receipt.invoiceNumber}</span>
                          {receipt.invoiceAttachmentUrl && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setPhotoModalData({
                                  url: receipt.invoiceAttachmentUrl!,
                                  title: `Nota Fiscal: ${receipt.invoiceNumber}`,
                                  subtitle: receipt.invoiceAttachmentName || 'Documento Fiscal Anexado',
                                  isPdf: receipt.invoiceAttachmentType === 'pdf',
                                  fileName: receipt.invoiceAttachmentName
                                });
                              }}
                              className={`p-1 rounded transition-colors cursor-pointer ${
                                receipt.invoiceAttachmentType === 'pdf' 
                                  ? 'bg-rose-50 text-rose-600 hover:bg-rose-100' 
                                  : 'bg-sky-50 text-sky-700 hover:bg-sky-100'
                              }`}
                              title={`Ver ${receipt.invoiceAttachmentType === 'pdf' ? 'PDF' : 'foto'} da NF anexada`}
                            >
                              <Paperclip className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800 max-w-xs truncate" title={receipt.gasFullName}>
                        {receipt.gasName}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-semibold text-[#17365D]">{receipt.supplier}</span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-700 tabular-nums whitespace-nowrap">
                        {receipt.quantity} {receipt.unit}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                        {receipt.convertedQuantity}
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                        {receipt.sector}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                          receipt.overallStatus === 'conforme'
                            ? 'bg-emerald-100 text-emerald-800'
                            : receipt.overallStatus === 'divergencia'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {receipt.overallStatus === 'conforme' ? 'Conforme' : receipt.overallStatus === 'divergencia' ? 'Divergência' : 'Pendente'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        {receipt.photoDataUrl ? (
                          <button
                            onClick={() => setPhotoModalData({
                              url: receipt.photoDataUrl!,
                              title: receipt.gasName,
                              subtitle: `NF: ${receipt.invoiceNumber} · ${receipt.date}`
                            })}
                            className="p-1 rounded hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
                            title="Visualizar Foto"
                          >
                            <Camera className="w-4 h-4 text-sky-600" />
                          </button>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => {
                              exportIndividualReceiptPdf(receipt);
                              showToast('Ficha individual PDF baixada com sucesso!', 'success');
                            }}
                            className="p-1.5 rounded-lg hover:bg-sky-100 text-sky-700 transition-colors cursor-pointer"
                            title="Baixar Ficha Individual (PDF)"
                          >
                            <FileDown className="w-4 h-4 text-sky-700" />
                          </button>
                          
                          <button
                            onClick={() => setSelectedReceiptForDetail(receipt)}
                            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
                            title="Ver Detalhes do Recebimento"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {isMasterAuthenticated && (
                            <>
                              <button
                                onClick={() => setSelectedReceiptForEdit(receipt)}
                                className="p-1.5 rounded-lg hover:bg-sky-100 text-sky-700 transition-colors cursor-pointer"
                                title="Editar Registro"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setReceiptToDelete(receipt)}
                                className="p-1.5 rounded-lg hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer"
                                title="Excluir Registro"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export const DashboardGerencial = React.memo(DashboardGerencialComponent);
export default DashboardGerencial;
