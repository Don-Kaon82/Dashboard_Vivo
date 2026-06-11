const entregas = [
  { id: 301, transportadora: "RotaMax", regiao: "Sudeste", prazo: 3, real: 7 },
  { id: 302, transportadora: "ViaCargo", regiao: "Sul", prazo: 5, real: 5 },
  { id: 303, transportadora: "FlashLog", regiao: "Nordeste", prazo: 4, real: 9 },
  { id: 304, transportadora: "RotaMax", regiao: "Norte", prazo: 6, real: 4 },
  { id: 305, transportadora: "ViaCargo", regiao: "Centro-Oeste", prazo: 2, real: 6 },
  { id: 306, transportadora: "FlashLog", regiao: "Sul", prazo: 5, real: 12 },
  { id: 307, transportadora: "RotaMax", regiao: "Sul", prazo: 6, real: 9 },
  { id: 308, transportadora: "ViaCargo", regiao: "Sudeste", prazo: 3, real: 4 },
  { id: 309, transportadora: "FlashLog", regiao: "Norte", prazo: 5, real: 5 },
  { id: 310, transportadora: "ViaCargo", regiao: "Nordeste", prazo: 4, real: 8 }
];

const regioes = ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"];
const transportadoras = [...new Set(entregas.map((entrega) => entrega.transportadora))];
const entregasProcessadas = entregas.map((entrega) => ({
  ...entrega,
  atraso: Math.max(entrega.real - entrega.prazo, 0)
}));

const elements = {
  totalEntregas: document.getElementById("totalEntregas"),
  entregasAtrasadas: document.getElementById("entregasAtrasadas"),
  percentualAtraso: document.getElementById("percentualAtraso"),
  transportadoraCritica: document.getElementById("transportadoraCritica"),
  regionFilter: document.getElementById("regionFilter"),
  carrierFilter: document.getElementById("carrierFilter"),
  alertsList: document.getElementById("alertsList"),
  deliveriesTable: document.getElementById("deliveriesTable"),
  rankingTable: document.getElementById("rankingTable"),
  exportButton: document.getElementById("exportButton")
};

let regionChart;
let carrierChart;
let criticalChart;

function populateFilters() {
  regioes.forEach((regiao) => {
    const option = document.createElement("option");
    option.value = regiao;
    option.textContent = regiao;
    elements.regionFilter.appendChild(option);
  });

  transportadoras.forEach((transportadora) => {
    const option = document.createElement("option");
    option.value = transportadora;
    option.textContent = transportadora;
    elements.carrierFilter.appendChild(option);
  });
}

function getFilteredDeliveries() {
  const selectedRegion = elements.regionFilter.value;
  const selectedCarrier = elements.carrierFilter.value;

  return entregasProcessadas.filter((entrega) => {
    const regionMatch = selectedRegion === "Todas" || entrega.regiao === selectedRegion;
    const carrierMatch = selectedCarrier === "Todas" || entrega.transportadora === selectedCarrier;
    return regionMatch && carrierMatch;
  });
}

function getDelayedDeliveries(data) {
  return data.filter((entrega) => entrega.atraso > 0);
}

function getCarrierRanking(data) {
  const ranking = transportadoras.map((transportadora) => {
    const atrasos = data.filter(
      (entrega) => entrega.transportadora === transportadora && entrega.atraso > 0
    ).length;

    return {
      transportadora,
      atrasos
    };
  });

  return ranking
    .filter((item) => item.atrasos > 0)
    .sort((a, b) => b.atrasos - a.atrasos || a.transportadora.localeCompare(b.transportadora));
}

function getRegionRanking(data) {
  return regioes
    .map((regiao) => ({
      regiao,
      atrasos: data.filter((entrega) => entrega.regiao === regiao && entrega.atraso > 0).length
    }))
    .filter((item) => item.atrasos > 0)
    .sort((a, b) => b.atrasos - a.atrasos || regioes.indexOf(a.regiao) - regioes.indexOf(b.regiao));
}

function animateNumber(element, value, suffix = "") {
  const duration = 760;
  const start = performance.now();
  const initialValue = Number(element.dataset.value || 0);
  const finalValue = Number(value);

  function update(currentTime) {
    const progress = Math.min((currentTime - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const currentValue = Math.round(initialValue + (finalValue - initialValue) * eased);

    element.textContent = `${currentValue}${suffix}`;
    element.dataset.value = currentValue;

    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }

  requestAnimationFrame(update);
}

function updateKpis(data) {
  const total = data.length;
  const delayed = getDelayedDeliveries(data).length;
  const percentage = total === 0 ? 0 : Math.round((delayed / total) * 100);
  const carrierRanking = getCarrierRanking(data);
  const topCarrier = carrierRanking.length ? carrierRanking[0].transportadora : "-";

  animateNumber(elements.totalEntregas, total);
  animateNumber(elements.entregasAtrasadas, delayed);
  animateNumber(elements.percentualAtraso, percentage, "%");
  elements.transportadoraCritica.textContent = topCarrier;
}

function createGradient(ctx, colorA, colorB) {
  const gradient = ctx.createLinearGradient(0, 0, 0, 320);
  gradient.addColorStop(0, colorA);
  gradient.addColorStop(1, colorB);
  return gradient;
}

function buildCharts() {
  const regionContext = document.getElementById("regionChart").getContext("2d");
  const carrierContext = document.getElementById("carrierChart").getContext("2d");
  const criticalContext = document.getElementById("criticalChart").getContext("2d");

  Chart.defaults.color = "#cbd5e1";
  Chart.defaults.font.family = "Inter, Arial, sans-serif";
  Chart.defaults.plugins.legend.labels.usePointStyle = true;

  regionChart = new Chart(regionContext, {
    type: "bar",
    data: {
      labels: regioes,
      datasets: [
        {
          label: "Entregas atrasadas",
          data: [],
          borderRadius: 8,
          backgroundColor: createGradient(regionContext, "rgba(34, 211, 238, 0.95)", "rgba(139, 92, 246, 0.72)")
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { backgroundColor: "#020617", borderColor: "rgba(34, 211, 238, 0.32)", borderWidth: 1 }
      },
      scales: {
        x: { grid: { display: false } },
        y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: "rgba(148, 163, 184, 0.12)" } }
      }
    }
  });

  carrierChart = new Chart(carrierContext, {
    type: "doughnut",
    data: {
      labels: transportadoras,
      datasets: [
        {
          data: [],
          borderWidth: 3,
          borderColor: "#111827",
          hoverOffset: 12,
          backgroundColor: ["#22d3ee", "#8b5cf6", "#ec4899"]
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "62%",
      plugins: {
        legend: { position: "bottom" },
        tooltip: { backgroundColor: "#020617", borderColor: "rgba(139, 92, 246, 0.32)", borderWidth: 1 }
      }
    }
  });

  criticalChart = new Chart(criticalContext, {
    type: "bar",
    data: {
      labels: [],
      datasets: [
        {
          label: "Dias de atraso",
          data: [],
          borderRadius: 8,
          backgroundColor: createGradient(criticalContext, "rgba(251, 113, 133, 0.95)", "rgba(250, 204, 21, 0.62)")
        }
      ]
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { backgroundColor: "#020617", borderColor: "rgba(251, 113, 133, 0.32)", borderWidth: 1 }
      },
      scales: {
        x: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: "rgba(148, 163, 184, 0.12)" } },
        y: { grid: { display: false } }
      }
    }
  });
}

function updateCharts(data) {
  const regionData = regioes.map((regiao) => {
    return data.filter((entrega) => entrega.regiao === regiao && entrega.atraso > 0).length;
  });

  const carrierData = transportadoras.map((transportadora) => {
    return data.filter((entrega) => entrega.transportadora === transportadora && entrega.atraso > 0).length;
  });

  const criticalDeliveries = [...data]
    .filter((entrega) => entrega.atraso > 0)
    .sort((a, b) => b.atraso - a.atraso || a.id - b.id);

  regionChart.data.datasets[0].data = regionData;
  regionChart.update();

  carrierChart.data.datasets[0].data = carrierData;
  carrierChart.update();

  criticalChart.data.labels = criticalDeliveries.map((entrega) => `Entrega ${entrega.id}`);
  criticalChart.data.datasets[0].data = criticalDeliveries.map((entrega) => entrega.atraso);
  criticalChart.update();
}

function getStatus(entrega) {
  if (entrega.atraso === 0) {
    return { label: "🟢 No Prazo", className: "on-time" };
  }

  if (entrega.atraso <= 3) {
    return { label: "🟡 Atenção", className: "attention" };
  }

  return { label: "🔴 Crítica", className: "critical" };
}

function updateDeliveriesTable(data) {
  elements.deliveriesTable.innerHTML = "";

  if (data.length === 0) {
    elements.deliveriesTable.innerHTML = '<tr class="empty-row"><td colspan="7">Nenhuma entrega encontrada</td></tr>';
    return;
  }

  data.forEach((entrega) => {
    const status = getStatus(entrega);
    const row = document.createElement("tr");

    row.innerHTML = `
      <td>${entrega.id}</td>
      <td>${entrega.transportadora}</td>
      <td>${entrega.regiao}</td>
      <td>${entrega.prazo}</td>
      <td>${entrega.real}</td>
      <td>${entrega.atraso}</td>
      <td><span class="status ${status.className}">${status.label}</span></td>
    `;

    elements.deliveriesTable.appendChild(row);
  });
}

function updateRankingTable(data) {
  const ranking = getCarrierRanking(data);
  elements.rankingTable.innerHTML = "";

  if (ranking.length === 0) {
    elements.rankingTable.innerHTML = '<tr class="empty-row"><td colspan="3">Nenhum atraso encontrado</td></tr>';
    return;
  }

  ranking.forEach((item, index) => {
    const row = document.createElement("tr");

    row.innerHTML = `
      <td>${index + 1}</td>
      <td>${item.transportadora}</td>
      <td>${item.atrasos}</td>
    `;

    elements.rankingTable.appendChild(row);
  });
}

function updateAlerts(data) {
  const total = data.length;
  const delayed = getDelayedDeliveries(data);
  const percentage = total === 0 ? 0 : Math.round((delayed.length / total) * 100);
  const carrierRanking = getCarrierRanking(data);
  const topCarrier = carrierRanking.length ? carrierRanking[0].transportadora : "Nenhuma transportadora";
  const criticalDelivery = [...data].sort((a, b) => b.atraso - a.atraso || a.id - b.id)[0];
  const regionRanking = getRegionRanking(data)
    .slice(0, 3)
    .map((item) => item.regiao);

  const criticalDeliveryText = criticalDelivery && criticalDelivery.atraso > 0
    ? `⚠ Entrega ${criticalDelivery.id} apresenta o maior atraso (${criticalDelivery.atraso} dias)`
    : "⚠ Nenhuma entrega apresenta atraso no filtro atual";

  const regionsText = regionRanking.length
    ? `⚠ Regiões ${formatList(regionRanking)} concentram a maior quantidade de atrasos`
    : "⚠ Nenhuma região concentra atrasos no filtro atual";

  const alerts = [
    `⚠ ${percentage}% das entregas estão atrasadas`,
    `⚠ ${topCarrier} possui o maior número de atrasos`,
    criticalDeliveryText,
    regionsText
  ];

  elements.alertsList.innerHTML = alerts
    .map((alert) => `<div class="alert-item">${alert}</div>`)
    .join("");
}

function formatList(items) {
  if (items.length <= 1) {
    return items.join("");
  }

  if (items.length === 2) {
    return `${items[0]} e ${items[1]}`;
  }

  return `${items.slice(0, -1).join(", ")} e ${items[items.length - 1]}`;
}

function updateDashboard() {
  const filteredDeliveries = getFilteredDeliveries();

  updateKpis(filteredDeliveries);
  updateCharts(filteredDeliveries);
  updateDeliveriesTable(filteredDeliveries);
  updateRankingTable(filteredDeliveries);
  updateAlerts(filteredDeliveries);
}

function exportReport() {
  const data = getFilteredDeliveries();
  const delayed = getDelayedDeliveries(data);
  const percentage = data.length === 0 ? 0 : Math.round((delayed.length / data.length) * 100);
  const ranking = getCarrierRanking(data);
  const topCarrier = ranking.length ? ranking[0].transportadora : "-";
  const criticalDelivery = [...data].sort((a, b) => b.atraso - a.atraso || a.id - b.id)[0];
  const generatedAt = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short"
  }).format(new Date());

  const escapeHtml = (value) => String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  const statusClass = (atraso) => {
    if (atraso === 0) return "status-ok";
    if (atraso <= 3) return "status-alert";
    return "status-critical";
  };

  const deliveryRows = data.map((entrega) => {
    const status = getStatus(entrega).label.replace(/^[^\s]+ /, "");
    return `
      <tr>
        <td class="center">${entrega.id}</td>
        <td>${escapeHtml(entrega.transportadora)}</td>
        <td>${escapeHtml(entrega.regiao)}</td>
        <td class="number">${entrega.prazo}</td>
        <td class="number">${entrega.real}</td>
        <td class="number strong">${entrega.atraso}</td>
        <td class="${statusClass(entrega.atraso)}">${escapeHtml(status)}</td>
      </tr>
    `;
  }).join("");

  const rankingRows = ranking.map((item, index) => `
    <tr>
      <td class="center">${index + 1}</td>
      <td>${escapeHtml(item.transportadora)}</td>
      <td class="number strong">${item.atrasos}</td>
    </tr>
  `).join("");

  const workbookHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="UTF-8">
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>Relatório Logístico</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:FreezePanes/>
                <x:FrozenNoSplit/>
                <x:SplitHorizontal>8</x:SplitHorizontal>
                <x:TopRowBottomPane>8</x:TopRowBottomPane>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <style>
        body {
          font-family: Aptos, Arial, sans-serif;
          color: #111827;
          background: #ffffff;
        }
        table {
          border-collapse: collapse;
          mso-table-lspace: 0pt;
          mso-table-rspace: 0pt;
        }
        .sheet {
          width: 980px;
        }
        .title {
          height: 42px;
          color: #ffffff;
          background: #111827;
          font-size: 22px;
          font-weight: 700;
          text-align: left;
          padding-left: 14px;
        }
        .subtitle {
          color: #cbd5e1;
          background: #111827;
          font-size: 12px;
          padding-left: 14px;
        }
        .spacer td {
          height: 10px;
          border: 0;
        }
        .kpi-label {
          color: #e5e7eb;
          background: #26324d;
          border: 1px solid #111827;
          font-size: 12px;
          font-weight: 700;
          text-align: center;
        }
        .kpi-value {
          color: #ffffff;
          background: #7c3aed;
          border: 1px solid #111827;
          font-size: 20px;
          font-weight: 700;
          text-align: center;
        }
        .kpi-value.blue {
          background: #0284c7;
        }
        .kpi-value.red {
          background: #e11d48;
        }
        .kpi-value.cyan {
          background: #0891b2;
        }
        .section-title {
          color: #ffffff;
          background: #111827;
          border: 1px solid #111827;
          font-size: 14px;
          font-weight: 700;
          padding: 8px;
        }
        th {
          color: #ffffff;
          background: #1f2937;
          border: 1px solid #0f172a;
          font-size: 12px;
          font-weight: 700;
          padding: 8px;
          text-align: center;
        }
        td {
          border: 1px solid #d1d5db;
          font-size: 12px;
          padding: 7px;
          vertical-align: middle;
        }
        .center {
          text-align: center;
        }
        .number {
          text-align: right;
        }
        .strong {
          font-weight: 700;
        }
        .zebra {
          background: #f8fafc;
        }
        .status-ok {
          color: #065f46;
          background: #d1fae5;
          font-weight: 700;
          text-align: center;
        }
        .status-alert {
          color: #92400e;
          background: #fef3c7;
          font-weight: 700;
          text-align: center;
        }
        .status-critical {
          color: #991b1b;
          background: #fee2e2;
          font-weight: 700;
          text-align: center;
        }
        .alert {
          color: #7f1d1d;
          background: #fff1f2;
          border: 1px solid #fecdd3;
          font-weight: 700;
        }
        .muted {
          color: #475569;
          background: #f1f5f9;
        }
      </style>
    </head>
    <body>
      <table class="sheet">
        <colgroup>
          <col style="width: 90px;">
          <col style="width: 180px;">
          <col style="width: 160px;">
          <col style="width: 90px;">
          <col style="width: 110px;">
          <col style="width: 130px;">
          <col style="width: 130px;">
        </colgroup>
        <tr>
          <td class="title" colspan="7">Dashboard Logístico Inteligente</td>
        </tr>
        <tr>
          <td class="subtitle" colspan="7">Relatório exportado em ${escapeHtml(generatedAt)}</td>
        </tr>
        <tr class="spacer"><td colspan="7"></td></tr>
        <tr>
          <td class="kpi-label" colspan="2">Total de Entregas</td>
          <td class="kpi-label" colspan="2">Entregas Atrasadas</td>
          <td class="kpi-label">Percentual</td>
          <td class="kpi-label" colspan="2">Transportadora Crítica</td>
        </tr>
        <tr>
          <td class="kpi-value blue" colspan="2">${data.length}</td>
          <td class="kpi-value red" colspan="2">${delayed.length}</td>
          <td class="kpi-value">${percentage}%</td>
          <td class="kpi-value cyan" colspan="2">${escapeHtml(topCarrier)}</td>
        </tr>
        <tr class="spacer"><td colspan="7"></td></tr>
        <tr>
          <td class="section-title" colspan="7">Alertas Operacionais</td>
        </tr>
        <tr>
          <td class="alert" colspan="7">⚠ ${percentage}% das entregas estão atrasadas</td>
        </tr>
        <tr>
          <td class="alert" colspan="7">⚠ ${escapeHtml(topCarrier)} possui o maior número de atrasos</td>
        </tr>
        <tr>
          <td class="alert" colspan="7">⚠ Entrega ${criticalDelivery ? criticalDelivery.id : "-"} apresenta o maior atraso (${criticalDelivery ? criticalDelivery.atraso : 0} dias)</td>
        </tr>
        <tr class="spacer"><td colspan="7"></td></tr>
        <tr>
          <td class="section-title" colspan="7">Tabela de Entregas</td>
        </tr>
        <tr>
          <th>ID</th>
          <th>Transportadora</th>
          <th>Região</th>
          <th>Prazo</th>
          <th>Dias Reais</th>
          <th>Dias de Atraso</th>
          <th>Status</th>
        </tr>
        ${deliveryRows}
        <tr class="spacer"><td colspan="7"></td></tr>
        <tr>
          <td class="section-title" colspan="3">Ranking de Problemas</td>
          <td class="muted" colspan="4">Ordenado pela maior quantidade de atrasos</td>
        </tr>
        <tr>
          <th>Posição</th>
          <th>Transportadora</th>
          <th>Quantidade de Atrasos</th>
          <th colspan="4">Observação</th>
        </tr>
        ${rankingRows || '<tr><td colspan="7" class="center">Nenhum atraso encontrado</td></tr>'}
      </table>
    </body>
    </html>
  `;

  const blob = new Blob(["\uFEFF", workbookHtml], { type: "application/vnd.ms-excel;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "relatorio-logistico-estilizado.xls";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function bindEvents() {
  elements.regionFilter.addEventListener("change", updateDashboard);
  elements.carrierFilter.addEventListener("change", updateDashboard);
  elements.exportButton.addEventListener("click", exportReport);
}

populateFilters();
buildCharts();
bindEvents();
updateDashboard();
