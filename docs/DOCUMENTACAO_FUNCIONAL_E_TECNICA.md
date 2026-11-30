# Documentação Funcional & Técnica
## Plataforma SaaS W.A. Climatização & Field Service Management

---

# PARTE I: DOCUMENTAÇÃO FUNCIONAL (Negócio & Operação)

---

## 1. Visão Geral do Produto

O ecossistema **W.A. Climatização** é uma plataforma SaaS B2B especializada em prestação de serviços de climatização, refrigeração e manutenção técnica predial/comercial/residencial. O produto foi concebido para atender tanto à operação da matriz quanto a outras empresas do setor que assinam a plataforma como solução White-label.

### Os 4 Pilares do Ecossistema

```mermaid
flowchart TD
    subgraph Pilar1["1. Captação & Portal Web"]
        P1A["Site Oficial"] --> P1B["Formulário Inteligente"]
        P1C["WhatsApp Leads"] --> P1B
    end

    subgraph Pilar2["2. ERP Comercial & IA"]
        P2A["Recepção de Pedidos"] --> P2B["Orçamentos com IA"]
        P2B --> P2C["Proposta Digital Interativa"]
        P2C --> P2D["Aprovação Online com PIX"]
    end

    subgraph Pilar3["3. Central Técnica & Field Service"]
        P3A["Ordem de Serviço (OS)"] --> P3B["Despacho do Técnico"]
        P3B --> P3C["Linha do Tempo ao Vivo"]
        P3C --> P3D["Fotos Antes / Depois & Check-in"]
        P3D --> P3E["Assinatura Digital no Celular"]
    end

    subgraph Pilar4["4. Estoque & Rastreabilidade"]
        P4A["Galpão Central"] <-->|Transferência| P4B["Van do Técnico"]
        P3E -->|Baixa Automática| P4B
        P3E --> P4C["Inventário Máquina (QR Code)"]
        P4C --> P4D["Contratos PMOC Recorrentes"]
    end

    Pilar1 --> Pilar2
    Pilar2 --> Pilar3
    Pilar3 --> Pilar4
```

---

## 2. Jornada do Usuário Ponta a Ponta

```mermaid
sequenceDiagram
    autonumber
    actor C as Cliente Final
    actor O as Orçamentista / Admin
    actor T as Técnico de Campo
    participant S as Plataforma / Banco

    C->>S: Envia pedido via formulário ou WhatsApp
    S->>O: Alerta de novo lead pendente na fila
    O->>S: Revisa dados e gera Orçamento com link
    S-->>C: Link da Proposta Digital (/proposta?token=...)
    C->>S: Clica em "Aprovar Orçamento"
    Note over S: Converte Orçamento em Ordem de Serviço (OS-2026-XXX)
    O->>T: Atribui OS ao Técnico e agenda data
    T->>S: Inicia deslocamento e dá Check-in no local
    S-->>C: Atualiza Linha do Tempo ao vivo (/acompanhar?token=...)
    T->>S: Envia fotos do antes, executa checklist e vácuo digital
    T->>S: Envia foto do depois e colhe assinatura do cliente
    S-->>S: Baixa automática de materiais na Van do Técnico
    S-->>S: Cadastra/Atualiza máquina com QR Code e inicia garantia de 90 dias
```

---

## 3. Matriz de Perfis de Acesso (RBAC)

| Funcionalidade / Módulo | Admin (Dono/Gerente) | Comercial (Orçamentista) | Técnico de Campo | Cliente Final (Público) |
| :--- | :---: | :---: | :---: | :---: |
| **Painel Financeiro & Faturamento** | ✅ Total | ❌ Sem acesso | ❌ Sem acesso | ❌ Sem acesso |
| **Gestão de Usuários & Equipe** | ✅ Total | ❌ Sem acesso | ❌ Sem acesso | ❌ Sem acesso |
| **Criar / Editar Orçamentos** | ✅ Total | ✅ Total | ❌ Leitura de OS | ❌ Somente aprovar o seu |
| **Executar OS & Check-in** | ✅ Total | ❌ Sem acesso | ✅ Apenas suas OSs | ❌ Apenas visualizar |
| **Upload de Fotos & Assinatura** | ✅ Total | ❌ Sem acesso | ✅ Suas OSs | ✅ Assinar na tela |
| **Estoque Galpão Central** | ✅ Total | ❌ Sem acesso | ❌ Apenas leitura | ❌ Sem acesso |
| **Estoque Van do Técnico** | ✅ Total | ❌ Sem acesso | ✅ Gerenciar sua van | ❌ Sem acesso |
| **Contratos PMOC (Lei 13.589)** | ✅ Total | ✅ Criação | ❌ Visualizar rotina | ✅ Ver seu certificado |
| **Configurações da Empresa (Logo/Cores)** | ✅ Total | ❌ Sem acesso | ❌ Sem acesso | ❌ Sem acesso |

---

## 4. Regras de Negócio Fundamentais

### 4.1 Regra do Dinheiro e Desconto PIX
- Todos os cálculos utilizam precisão exata de duas casas decimais no banco (`NUMERIC(10,2)`).
- Todo orçamento calcula simultaneamente:
  - **Valor Integral**: Parcelável em cartão.
  - **Valor à Vista no PIX**: Aplica desconto padrão parametrizável (ex: 5% off).
  - **Chave PIX e Favorecido**: Exibidos na proposta com botão "Copiar Chave PIX" com dados oficiais do tenant.

### 4.2 Pedidos com Múltiplas Máquinas
- O formulário web (`index.html`) permite ao cliente adicionar $N$ aparelhos no mesmo envio (`+ Adicionar outro aparelho`).
- A IA do ecossistema ([interpretar-pedido.ts](file:///c:/Projetos/wa-central-tecnica/src/lib/interpretar-pedido.ts)) processa texto estruturado ou mensagem aberta do WhatsApp, agrupando marca, modelo, capacidade e serviços individuais em uma proposta unificada com totalizador geral e detalhamento por máquina.

### 4.3 Gestão de Estoque Físico: Galpão vs. Van do Técnico
- **Estoque Galpão Central (`stock_central`)**: Saldo estocado na sede da empresa.
- **Estoque Van do Técnico (`stock_vehicle`)**: Saldo em trânsito no veículo de cada técnico.
- **Transferência Galpão ➔ Van**: O operador registra a carga do veículo com histórico auditável.
- **Baixa Automática na Conclusão da OS**: Quando a OS é finalizada com fotos e assinatura, os insumos utilizados (metros de cobre, kg de gás, suportes, capacitores) são abatidos automaticamente do saldo da van do técnico sem intervenção manual.
- **Alerta de Estoque Mínimo**: Itens com saldo total abaixo do mínimo são destacados em vermelho/âmbar no painel com botão de compra rápida.

### 4.4 Inventário de Máquinas e Rastreabilidade por QR Code
- Cada máquina instalada ou reparada recebe um registro individual em `customer_equipments`.
- O técnico ou cliente pode escanear o QR Code da máquina para:
  - Ver histórico completo de instalações, limpezas e laudos.
  - Acessar manual e diagramas daquele modelo específico.
  - Checar a vigência da garantia técnica de 90 dias.

---

# PARTE II: DOCUMENTAÇÃO TÉCNICA (Arquitetura & Engenharia)

---

## 5. Topologia e Arquitetura de Software

```mermaid
graph TB
    subgraph Frontend["Frontend (Next.js 14 App Router)"]
        UI_Web["Painel ERP / Central Técnica (SSR + RSC)"]
        UI_Client["Portal da Proposta & Acompanhamento Live"]
        UI_Static["Site Institucional & Orçamentos (Vanilla JS)"]
    end

    subgraph Backend["API & Regras de Negócio (Next.js Routes)"]
        API_Auth["/api/auth (Sessão & Tokens)"]
        API_Quotes["/api/public/quotes (Orçamentos)"]
        API_WO["/api/work-orders (Ordens de Serviço)"]
        API_Inv["/api/inventory (Estoque & Movimentações)"]
        API_Equip["/api/customer-equipments (QR Code)"]
        API_PMOC["/api/pmoc (Contratos Recorrentes)"]
        API_AI["/api/ai & /api/public/interpretar-pedido (Gemini)"]
    end

    subgraph Storage["Banco de Dados & Storage (Supabase)"]
        DB_Postgres[("PostgreSQL 15 (Multi-tenant + RLS)")]
        S3_Buckets["Storage S3 (work-order-media)"]
        Realtime_WS["Postgres Realtime (WebSockets)"]
    end

    Frontend --> Backend
    Backend --> Storage
    Realtime_WS -.->|Eventos ao Vivo| UI_Client
```

---

## 6. Dicionário de Dados do Banco (PostgreSQL)

O banco de dados é estruturado em torno do isolamento por `tenant_id` (chave estrangeira referenciando `organization_settings.id`).

### 6.1 Tabela `organization_settings` (Empresas / Tenants)
| Coluna | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `UUID PK` | Identificador único da empresa (W.A.: `631cc317-1b0e-4ab7-b222-cd61a51cce8c`). |
| `slug` | `TEXT UNIQUE` | Identificador textual na URL (ex: `wa-climatizacao`). |
| `company_name` | `TEXT` | Razão Social ou Nome Fantasia exibido na proposta. |
| `cnpj` | `TEXT` | CNPJ oficial da empresa prestadora. |
| `phone` / `whatsapp` | `TEXT` | Telefones de contato e atendimento direto. |
| `pix_key` / `pix_receiver` | `TEXT` | Chave PIX e nome do titular para recebimento. |
| `warranty_days` | `INTEGER` | Prazo de garantia legal/técnica (padrão 90 dias). |
| `primary_color` | `TEXT` | Cor hexadecimal principal do tema White-label. |
| `logo_url` | `TEXT` | URL da imagem do logotipo da empresa prestadora. |

### 6.2 Tabela `profiles` (Colaboradores e Acessos)
| Coluna | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `UUID PK` | Vinculado a `auth.users(id)`. |
| `tenant_id` | `UUID FK` | Empresa a que o colaborador pertence. |
| `full_name` | `TEXT` | Nome completo do profissional. |
| `role` | `TEXT` | `admin`, `commercial`, `technician` ou `client`. |
| `status` | `TEXT` | `active`, `blocked` ou `pending`. |
| `ai_daily_limit` | `INTEGER` | Cota diária de consultas à IA de manuais. |

### 6.3 Tabela `customers` (Clientes Unificados)
| Coluna | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `UUID PK` | Identificador do cliente. |
| `tenant_id` | `UUID FK` | Isolamento por empresa prestadora. |
| `name` | `TEXT` | Nome do cliente ou empresa atendida. |
| `phone` | `TEXT` | Telefone limpo (apenas dígitos) para busca rápida. |
| `address` / `city` | `TEXT` | Local padrão do atendimento técnico. |

### 6.4 Tabela `quotes` (Orçamentos & Propostas)
| Coluna | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `UUID PK` | Identificador do orçamento. |
| `tenant_id` | `UUID FK` | Isolamento multi-empresa. |
| `quote_number` | `TEXT UNIQUE` | Numeração legível (ex: `#ORC-2026-001`). |
| `total` / `total_pix` | `NUMERIC(10,2)` | Valores com cálculo exato de desconto. |
| `status` | `TEXT` | `Pendente`, `Aprovado`, `Recusado`, `Em Negociação`, `Cancelado`. |
| `share_token` | `TEXT UNIQUE` | Token seguro para acesso público do cliente (`/proposta?token=...`). |
| `items` | `JSONB` | Lista detalhada de itens, quantidades e valores. |

### 6.5 Tabela `work_orders` (Ordens de Serviço)
| Coluna | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `UUID PK` | Identificador da OS. |
| `tenant_id` | `UUID FK` | Isolamento multi-empresa. |
| `order_number` | `TEXT UNIQUE` | Numeração sequencial (ex: `OS-2026-001`). |
| `quote_id` | `UUID FK` | Vínculo com a proposta comercial aprovada. |
| `technician_id` | `UUID FK` | Técnico de campo designado para a execução. |
| `status` | `TEXT` | `pendente`, `em_deslocamento`, `em_andamento`, `concluida`. |
| `checklist` | `JSONB` | Itens técnicos inspecionados com assinatura digital e carimbo de data. |
| `share_token` | `TEXT UNIQUE` | Token de acompanhamento ao vivo do cliente (`/acompanhar?token=...`). |

### 6.6 Tabela `work_order_events` (Linha do Tempo e Fotos)
| Coluna | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `UUID PK` | Identificador do evento. |
| `work_order_id` | `UUID FK` | Vínculo com a Ordem de Serviço. |
| `event_type` | `TEXT` | `checkin`, `foto_antes`, `imprevisto_adicional`, `foto_depois`, `checkout`. |
| `media_urls` | `TEXT[]` | URLs das fotos de campo armazenadas no Supabase Storage. |
| `additional_amount` | `NUMERIC(10,2)` | Valor de serviços extras identificados em campo. |
| `status` | `TEXT` | `pendente`, `aprovado` (pelo cliente no portal) ou `recusado`. |

### 6.7 Tabela `stock_items` (Itens de Estoque)
| Coluna | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `UUID PK` | Identificador do insumo. |
| `tenant_id` | `UUID FK` | Empresa proprietária do estoque. |
| `code` | `TEXT` | Código único do material (ex: `COBRE-14`, `GAS-R410A`). |
| `category` | `TEXT` | `pipe`, `gas`, `bracket`, `electrical`, `tool`, `chemical`, `part`. |
| `stock_central` | `NUMERIC(10,2)` | Saldo no galpão central. |
| `stock_vehicle` | `NUMERIC(10,2)` | Saldo na van do técnico de campo. |
| `min_stock_alert` | `NUMERIC(10,2)` | Quantidade de segurança para disparo de reposição. |

### 6.8 Tabela `stock_movements` (Livro-Razão Imutável)
| Coluna | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `UUID PK` | Identificador da movimentação. |
| `item_id` | `UUID FK` | Material movimentado. |
| `movement_type` | `TEXT` | `in_purchase`, `out_work_order`, `transfer_to_vehicle`, `transfer_to_central`, etc. |
| `quantity` | `NUMERIC(10,2)` | Quantidade movimentada (positiva). |
| `from_location` / `to_location` | `TEXT` | Origem e destino (`central`, `vehicle`, `client_site`, `supplier`). |
| `work_order_id` | `UUID FK` | Vínculo com a OS no caso de consumo de material. |
| `performed_by` | `TEXT` | Nome do operador ou técnico responsável. |

### 6.9 Tabela `customer_equipments` (Inventário de Máquinas)
| Coluna | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `UUID PK` | Identificador da máquina. |
| `customer_id` | `UUID FK` | Proprietário do aparelho. |
| `brand` / `model` | `TEXT` | Marca (Daikin, Vix, LG, etc.) e modelo. |
| `serial_number` | `TEXT` | Número de série de fábrica do equipamento. |
| `qr_code` | `TEXT UNIQUE` | Código hexadecimal para leitura direta em campo via câmera. |
| `last_maintenance_at` | `TIMESTAMPTZ` | Data e hora do último atendimento concluído. |

---

## 7. Políticas de Segurança (Row-Level Security - RLS)

Todas as tabelas possuem RLS ativado no PostgreSQL com as seguintes diretrizes:

1. **Isolamento de Tenant**:
   ```sql
   CREATE POLICY "Tenant gerencia apenas seus clientes" ON public.customers
       FOR ALL TO authenticated
       USING (tenant_id = public.current_tenant_id())
       WITH CHECK (tenant_id = public.current_tenant_id());
   ```
2. **Restrição por Papel (RBAC)**:
   - Técnicos acessam apenas ordens de serviço atribuídas ao seu `auth.uid()` ou OSs sem técnico designado:
   ```sql
   CREATE POLICY "Acesso a ordens de servico por tenant e role" ON public.work_orders
       FOR ALL TO authenticated
       USING (
           tenant_id = public.current_tenant_id()
           AND (
               public.current_user_role() IN ('admin', 'commercial')
               OR technician_id = auth.uid()
               OR technician_id IS NULL
           )
       );
   ```
3. **Acesso Público Restrito por Token**:
   - Clientes anônimos só conseguem ler propostas e acompanhar sua OS se fornecerem o `share_token` correspondente:
   ```sql
   CREATE POLICY "Cliente visualiza orcamento publico por token" ON public.quotes
       FOR SELECT TO anon
       USING (share_token IS NOT NULL);
   ```

---

## 8. Catálogo de APIs REST do Ecossistema

| Método | Endpoint | Autenticação | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/organization?slug=...` | Pública | Retorna dados visuais, logo e PIX da empresa. |
| `POST`| `/api/public/leads` | Pública | Recebe lead estruturado do site com fallback para IA. |
| `GET` | `/api/public/leads` | Privada | Fila de pedidos recebidos aguardando orçamento. |
| `GET` | `/api/public/quotes?token=...` | Pública | Consulta proposta pelo token de compartilhamento. |
| `POST`| `/api/public/quotes` | Pública/Privada | Criação ou atualização de proposta comercial. |
| `POST`| `/api/public/quotes/status` | Pública | Aprovação digital do orçamento e conversão em OS. |
| `POST`| `/api/work-orders/status` | Privada/Técnico | Atualiza status da OS, salva assinatura e baixa estoque. |
| `POST`| `/api/work-orders/upload` | Privada/Técnico | Upload de fotos de campo (antes / depois) no bucket S3. |
| `GET` | `/api/inventory?category=...` | Privada | Listagem do estoque central e da van do técnico. |
| `POST`| `/api/inventory` | Privada | Registra transferências e entradas de compras. |
| `GET` | `/api/customer-equipments?identifier=...` | Pública/Privada | Busca máquina por QR Code ou número de série. |
| `POST`| `/api/pmoc` | Privada | Emissão de contratos PMOC e agendamento de preventivas. |

---

## 9. Roteamento, `basePath` e Redirecionamentos Automáticos

O aplicativo Next.js opera com `basePath: '/manual'` para viabilizar montagem em subdiretórios no domínio principal.

Para eliminar atritos operacionais e erros `404`, o arquivo [next.config.mjs](file:///c:/Projetos/wa-central-tecnica/next.config.mjs) contém redirecionamentos automáticos nativos com `basePath: false`:

- `http://localhost:3000/` ➔ Redireciona para `/manual/dashboard` (ou `/manual/login` se não autenticado).
- `http://localhost:3000/login` ➔ Redireciona para `/manual/login`.
- `http://localhost:3000/orcamentos` ➔ Redireciona para `/manual/orcamentos`.
- `http://localhost:3000/ordens-servico` ➔ Redireciona para `/manual/ordens-servico`.
- `http://localhost:3000/estoque` ➔ Redireciona para `/manual/estoque`.

---

## 10. Manual Operacional do Administrador

### Inicialização do Ambiente Local
```powershell
# 1. Navegue até a pasta do projeto
cd c:\Projetos\wa-central-tecnica

# 2. Inicie o servidor
npm.cmd run dev
```
- **Acesso Principal**: [http://localhost:3000](http://localhost:3000)
- **Tela de Orçamentos do Site**: [http://localhost:5000/orcamentos.html](http://localhost:5000/orcamentos.html)

### Credenciais Padrão do Sistema
- **Administrador (Dono)**: `admin@waarcondicionado.com.br` / `Admin@WA2026`
- **Técnico de Campo**: `tecnico@waarcondicionado.com.br` / `Tecnico@WA2026`

### Execução de Testes Automatizados E2E
```powershell
node scripts/test_ecosystem_e2e.mjs
```
Este script testa o ciclo de vida completo: validação de tenant, criação de lead, proposta com desconto PIX, aprovação digital, criação de OS, baixa de estoque e registro de equipamento por QR Code, limpando os dados de teste ao final.
