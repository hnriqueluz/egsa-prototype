# Sistema Visual e Design — EGSA do Brasil

Documentação gerada diretamente a partir de `src/index.css`, `index.html` e dos componentes em `src/components/`.

---

## 1. Tokens e paleta de cores

### Variáveis CSS (`src/index.css:4-34`)
- **Marca / Destaque**: `--brand: #17375E`, `--brand-hover: #112B4B`, `--brand-soft: #EAF0F7`, `--accent: #0284C7`
- **Neutros**: `--bg: #F8FAFC`, `--surface: #FFFFFF`, `--surface-2: #F1F5F9`, `--border: #E2E8F0`
- **Texto**: `--text: #0F172A`, `--text-muted: #64748B`, `--text-faint: #94A3B8`
- **Semânticas**:
  - Sucesso: `--success-bg: #DCFCE7`, `--success-text: #15803D`
  - Alerta/Pendente: `--warning-bg: #FEF3C7`, `--warning-text: #B45309`
  - Erro/Divergência: `--danger-bg: #FEE2E2`, `--danger-text: #B91C1C`
  - Neutro: `--neutral-bg: #F1F5F9`, `--neutral-text: #475569`
- **Sombra de sobreposição**: `--shadow-overlay: 0 8px 24px rgba(15, 23, 42, 0.08)`

### Cores recorrentes aplicadas nos componentes (Tailwind)
- **Azul marinho institucional**: `#17365D` (header, topo do formulário, cabeçalho de tabela, botões primários), `#0D213A` (bordas/gradientes), `#0B192C` (fundo da `WelcomeLanding`, modais do Dashboard e rodapé).
- **Exportação Excel**: `#107C41` / hover `#0B5A2F` (`Header.tsx:167`, `DashboardGerencial.tsx:1007`, `TabelaAnalitica.tsx:362`).
- **Palco da animação pós-salvamento (`SaveSuccessAnimationModal.tsx`)**: fundo `#13131C`, gradiente violeta `#6E5BFF` → ciano `#38C6FF`, glow azul `#5096FF` (`opacity 0.8`).

---

## 2. Tipografia

- **Carregamento atual** (`[possível inconsistência]` documentada em `docs/BUSINESS_RULES.md`):
  - `index.html:16` importa `Plus Jakarta Sans` e `JetBrains Mono`.
  - `src/index.css:2` importa `Inter` e `JetBrains Mono` e define `body` com `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif` em `14px` (`src/index.css:43-51`).
- **Hierarquia base (`src/index.css:53-74`)**: `h1` (`24px`, weight 600), `h2` (`20px`, weight 600), `h3` (`16px`, weight 600). Nos componentes há overrides via classes utilitárias (`text-3xl sm:text-4xl font-extrabold` no `DashboardGerencial`, `text-lg sm:text-xl font-bold` no formulário).
- **Alinhamento numérico e códigos (`src/index.css:213-221`)**: `.tabular-nums` (`font-variant-numeric: tabular-nums`) e `.font-mono-code` (`JetBrains Mono`) aplicados a quantidades, fatores, horários e números de NF.

---

## 3. Layout e estrutura de telas

- **Header fixo (`Header.tsx:103`)**: `sticky top-0 z-40`, altura `h-16`, fundo `#17365D`, navegação central em desktop (`hidden md:flex`) e drawer expansível no mobile (`md:hidden`).
- **Containers**:
  - `.app-shell-container` (`src/index.css:189-210`) define `max-width: 1280px` responsivo; telas usam `max-w-4xl` (`FormularioRecebimento.tsx:382`) e `max-w-7xl` (`DashboardGerencial.tsx:636`, `TabelaAnalitica.tsx:324`).
- **WelcomeLanding (`WelcomeLanding.tsx`)**: tela escura `#0B192C` com card central `max-w-md`, inclinação 3D por mouse/toque/giroscópio (`DeviceOrientationEvent`), iluminação radial e efeito shimmer (`.animate-shimmer-6s`).
- **Dashboard (`DashboardGerencial.tsx`)**: alternador entre **Modo Grade** (2 cards grandes de destaque + 4 cards secundários) e **Modo 3D** (`CardSwap.tsx` com GSAP e bloqueio de gesto horizontal vs rolagem vertical), barra de filtros de 6 colunas em desktop, `LineChart` Recharts (`280px` de altura), cards de fornecedor e tabela de últimos 8 registros.
- **Tabela Analítica (`TabelaAnalitica.tsx`)**: lista virtualizada (`react-window`) com largura mínima fixa `min-w-[1560px]` e linhas de altura `48px` (altura máxima do viewport da lista `520px`).

---

## 4. Regras críticas de CSS e responsividade móvel

- **Campos Data e Horário (`#formulario-data-horario`)**:
  - `src/index.css:82-155` e `src/components/FormularioRecebimento.tsx:520-646` normalizam `<input type="date">` e `<input type="time">` no WebKit/iOS Safari para impedir estouro horizontal e desalinhamento com o campo de Nota Fiscal (`width: 100%`, `max-width: 100%`, `min-width: 0`, `box-sizing: border-box`, `appearance: none`, altura fixa `48px`, `::-webkit-date-and-time-value` alinhado à esquerda com `display: flex; align-items: center`).
  - Qualquer alteração nesses inputs deve preservar `#formulario-data-horario` e o alinhamento com `#input-numero-nf`.

---

## 5. Modais, feedback e acessibilidade

- **Backdrop de modais**: `fixed inset-0 z-50` com `bg-slate-950/75 backdrop-blur-sm` (ou `bg-slate-950/50 backdrop-blur-[2px]` em `DeleteConfirmModal.tsx:19`), `role="dialog"` e `aria-modal="true"` nos modais principais.
- **Modal de sucesso pós-salvamento (`SaveSuccessAnimationModal.tsx`)**: palco SVG `viewBox="0 0 470 260"` sobre `#13131C`, track permanente (`r=77`, `strokeWidth=11`, branco 8%), arco `0.4–2.0s` (`easeInOut`), preenchimento `2.0–2.2s` com glow azul, check `2.2–2.5s` (`easeOut`), pop `2.15–2.6s` (escala `1 → 1.12 → 1`), permanecendo estático após `2.6s` com os botões `"Novo Recebimento"` e `"Ver no Dashboard"`.
- **Carregamento e Toast (`App.tsx:24-39, 111-138`)**: barra linear fixa no topo para `React.lazy` + toast no canto inferior direito (`4500ms`).
- **Acessibilidade (`src/index.css:76-79, 255-264`)**: `:focus-visible` com contorno `2px solid var(--brand)` e suporte a `prefers-reduced-motion: reduce`.
