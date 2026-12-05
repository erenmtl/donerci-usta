// ============================================================================
// 📈 DEFTER, ŞUBE BAZLI DETAYLI İSTATİSTİKLER, GRAFİKLER VE BAŞARIMLAR (LedgerTab.ts)
// ============================================================================

import type { GameEngine } from '../../core/GameEngine.ts';
import type { BranchState, DailyLedgerEntry } from '../../types/index.ts';
import { ChartRenderer } from '../../render/ChartRenderer.ts';
import { ACHIEVEMENTS } from '../../data/achievements.ts';
import { I18n } from '../../core/i18n.ts';
import { escapeHtml } from '../../core/sanitize.ts';

export class LedgerTab {
  public static selectedBranchScope: string = 'all';

  public static render(container: HTMLElement, engine: GameEngine, onOpenLifeSummary?: () => void): void {
    const st = engine.state;
    const branches = st.branches || [];
    if (this.selectedBranchScope !== 'all' && !branches.some((b) => b.id === this.selectedBranchScope)) {
      this.selectedBranchScope = 'all';
    }

    const pickedBranch: BranchState | undefined =
      this.selectedBranchScope === 'all' ? undefined : branches.find((b) => b.id === this.selectedBranchScope);

    // Seçilen kapsam (Tüm Zincir veya tek bir şube) için defter geçmişi & KPI'lar
    const activeHistory: DailyLedgerEntry[] = pickedBranch
      ? pickedBranch.ledgerHistory && pickedBranch.ledgerHistory.length > 0
        ? pickedBranch.ledgerHistory
        : [
            {
              day: st.time.day,
              dateLabel: `Bugün (Gün ${st.time.day})`,
              revenue: Math.round(pickedBranch.todayRevenue),
              ingredientCost: Math.round(pickedBranch.todayIngredientCost),
              operatingCost: Math.round(
                pickedBranch.todayRentAndTax + pickedBranch.todayLogisticsCost + pickedBranch.todayStaffCost
              ),
              familyCost: 0,
              investmentIncome: 0,
              netProfit: Math.round(pickedBranch.todayNetProfit),
              customersServed: pickedBranch.todayCustomers,
              customersLost: 0,
              inflationIndex: st.finance.inflationIndex
            }
          ]
      : st.finance.ledgerHistory;

    const totalIngCost = activeHistory.reduce((s, d) => s + d.ingredientCost, 0);
    const totalOpCost = activeHistory.reduce((s, d) => s + d.operatingCost, 0);
    const totalFamCost = activeHistory.reduce((s, d) => s + d.familyCost, 0);

    const branchHourly = pickedBranch
      ? pickedBranch.id === st.activeBranchId
        ? st.finance.hourlyStats
        : pickedBranch.hourlyStats || []
      : st.finance.hourlyStats;

    const branchCustSeg = pickedBranch
      ? pickedBranch.id === st.activeBranchId
        ? st.finance.todayStats.byCustomerType
        : pickedBranch.customerTypeStats || { ogrenci: 4, isci: 4, aile: 4, turist: 2, esnaf: 3 }
      : st.finance.todayStats.byCustomerType;

    const mgrForBranch = pickedBranch
      ? st.chainManagement?.managers?.find(
          (m) => m.id === pickedBranch.managerId || (m.level === 'sube' && m.assignedId === pickedBranch.id)
        )
      : undefined;

    container.innerHTML = `
      <div class="panel-scroll">
        <div class="section-title">
          <div>
            <h2>📈 Muhasebe Defteri, Şube Bazlı İstatistikler & Analiz</h2>
            <p style="font-size:0.82rem;color:var(--text-secondary);font-weight:600;">
              Tüm zincirin konsolide verilerini veya her şubenin kendi özel ciro, kâr, müşteri ve saatlik performans verilerini ayrı ayrı inceleyin.
            </p>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" id="btn-ledger-life-summary">📜 Paylaşılabilir Hayat Özeti Kartı</button>
          </div>
        </div>

        <!-- ŞUBE BAZLI İSTATİSTİK SEÇİCİ -->
        <div class="game-card" style="margin-bottom:16px;border-color:var(--accent-secondary);">
          <div class="card-head" style="align-items:center;">
            <div>
              <span class="card-kicker">📊 ŞUBE BAZLI VERİ & PERFORMANS FİLTRESİ</span>
              <div class="card-title">
                ${pickedBranch ? `🏪 ${escapeHtml(pickedBranch.name)} — Özel Şube İstatistikleri` : `🌐 Tüm Zincir (${branches.length} Lokasyon) — Konsolide İstatistikler`}
              </div>
            </div>
            <select id="sel-ledger-branch-scope" class="form-select" style="width:auto;min-width:220px;padding:6px 10px;font-size:0.84rem;">
              <option value="all" ${this.selectedBranchScope === 'all' ? 'selected' : ''}>🌐 Tüm Zincir (Konsolide - ${branches.length} Şube)</option>
              ${branches
                .map(
                  (b) =>
                    `<option value="${b.id}" ${this.selectedBranchScope === b.id ? 'selected' : ''}>${b.isFranchise ? '◆ BAYİ' : '🏪'} ${b.provinceName} - ${b.districtName} (${Math.round(b.todayRevenue).toLocaleString('tr-TR')} ₺)</option>`
                )
                .join('')}
            </select>
          </div>

          ${
            pickedBranch
              ? `
            <div class="kpi-strip" style="margin-bottom:0;">
              <div class="kpi-box">
                <span class="kpi-label">BUGÜNKÜ ŞUBE CİROSU</span>
                <span class="kpi-value" style="color:var(--emerald);">${Math.round(pickedBranch.todayRevenue).toLocaleString('tr-TR')} ₺</span>
                <span class="kpi-sub">Rekor Gün: ${Math.round(pickedBranch.bestDayRevenue || pickedBranch.todayRevenue).toLocaleString('tr-TR')} ₺</span>
              </div>
              <div class="kpi-box">
                <span class="kpi-label">TOPLAM KÜMÜLATİF KÂR</span>
                <span class="kpi-value" style="color:${pickedBranch.totalCumulativeProfit >= 0 ? 'var(--accent-secondary)' : 'var(--danger-light)'};">${Math.round(pickedBranch.totalCumulativeProfit).toLocaleString('tr-TR')} ₺</span>
                <span class="kpi-sub">Açık Gün: ${pickedBranch.daysOpen || 1} Gün • Toplam Ciro: ${Math.round(pickedBranch.totalRevenue || pickedBranch.todayRevenue).toLocaleString('tr-TR')} ₺</span>
              </div>
              <div class="kpi-box">
                <span class="kpi-label">SERVİS EDİLEN MÜŞTERİ</span>
                <span class="kpi-value" style="color:var(--sky);">${(pickedBranch.totalCustomersServed || pickedBranch.todayCustomers).toLocaleString('tr-TR')} Kişi</span>
                <span class="kpi-sub">Bugün: ${pickedBranch.todayCustomers} Müşteri • Kapasite: ${pickedBranch.seatingCapacity} Koltuk</span>
              </div>
              <div class="kpi-box">
                <span class="kpi-label">KALİTE & YÖNETİM</span>
                <span class="kpi-value">${pickedBranch.neighborhoodReputation}★ • %${Math.round(pickedBranch.hygiene)}🧼</span>
                <span class="kpi-sub">${pickedBranch.isFranchise ? `Bayi (%${pickedBranch.franchiseRoyaltyPct || 10} Pay)` : mgrForBranch ? `👔 Müdür: ${mgrForBranch.name}` : 'Müdür Atanmadı'}</span>
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;font-size:0.78rem;color:var(--text-secondary);">
              <span class="badge badge-info">📍 Bölge: ${pickedBranch.regionName || 'Marmara'}</span>
              <span class="badge badge-neutral">🪑 Dekor: ${pickedBranch.decorScore} • Personel: ${pickedBranch.staffCount}</span>
              <span class="badge badge-warning">🚚 Lojistik: x${pickedBranch.logisticsMultiplier.toFixed(2)} • Kira Baz: ${pickedBranch.dailyRentBase} ₺</span>
              ${pickedBranch.competitor ? `<span class="badge badge-danger">⚔️ Aktif Rakip: ${pickedBranch.competitor.name} (%${pickedBranch.competitor.marketShare} Pay)</span>` : ''}
              ${pickedBranch.monopolyBonusEarned ? `<span class="badge badge-success">🏆 Mahalle Tekeli</span>` : ''}
            </div>
          `
              : `
            <div class="kpi-strip" style="margin-bottom:0;">
              <div class="kpi-box">
                <span class="kpi-label">ZİNCİR GÜNLÜK CİRO</span>
                <span class="kpi-value" style="color:var(--emerald);">${Math.round(branches.reduce((s, b) => s + b.todayRevenue, 0)).toLocaleString('tr-TR')} ₺</span>
                <span class="kpi-sub">${branches.length} Aktif Lokasyon</span>
              </div>
              <div class="kpi-box">
                <span class="kpi-label">TOPLAM MÜŞTERİ (TÜM ZAMANLAR)</span>
                <span class="kpi-value" style="color:var(--sky);">${(st.quests?.lifetimeCustomersServed || 0).toLocaleString('tr-TR')}</span>
                <span class="kpi-sub">Bugün: ${branches.reduce((s, b) => s + b.todayCustomers, 0)} Müşteri</span>
              </div>
              <div class="kpi-box">
                <span class="kpi-label">ZİNCİR KÜMÜLATİF KÂR</span>
                <span class="kpi-value" style="color:var(--accent-secondary);">${Math.round(branches.reduce((s, b) => s + b.totalCumulativeProfit, 0)).toLocaleString('tr-TR')} ₺</span>
                <span class="kpi-sub">Net Servet: ${engine.getNetWorth().toLocaleString('tr-TR')} ₺</span>
              </div>
              <div class="kpi-box">
                <span class="kpi-label">ORTALAMA HİJYEN & İTİBAR</span>
                <span class="kpi-value">%${Math.round(branches.reduce((s, b) => s + b.hygiene, 0) / Math.max(1, branches.length))} • ${Math.round(st.reputation.countryReputation)}★</span>
                <span class="kpi-sub">Yıl ${st.time.year} • Gün ${st.time.day} (${st.time.daysPerYear || 30}g/Yıl)</span>
              </div>
            </div>
          `
          }
        </div>

        ${
          pickedBranch
            ? `
          <div class="dashboard-2col">
            <div class="game-card">
              <div class="card-head">
                <div>
                  <span class="card-kicker">ŞUBE SAATLİK AKIŞ</span>
                  <div class="card-title">📈 ${pickedBranch.districtName} — Gün İçi Ciro & Maliyet Eğrisi</div>
                </div>
              </div>
              ${ChartRenderer.renderIntradayAreaChart(branchHourly)}
            </div>
            <div class="game-card">
              <div class="card-head">
                <div>
                  <span class="card-kicker">ŞUBE MÜŞTERİ DAĞILIMI</span>
                  <div class="card-title">👥 ${pickedBranch.districtName} — Müşteri Profili</div>
                </div>
              </div>
              ${ChartRenderer.renderSegmentedBar([
                { label: 'Öğrenci', value: Math.max(1, branchCustSeg.ogrenci || 0), color: '#f5c76b' },
                { label: 'Sanayi / İşçi', value: Math.max(1, branchCustSeg.isci || 0), color: '#38d39f' },
                { label: 'Aile', value: Math.max(1, branchCustSeg.aile || 0), color: '#63b3ed' },
                { label: 'Komşu Esnaf', value: Math.max(1, branchCustSeg.esnaf || 0), color: '#b794f4' },
                { label: 'Turist', value: Math.max(1, branchCustSeg.turist || 0), color: '#f68773' }
              ])}
            </div>
          </div>
        `
            : ''
        }

        <div class="game-card" style="margin-bottom:18px;">
          <div class="card-head">
            <div>
              <span class="card-kicker">MALİYET YAPISI ANALİZİ</span>
              <div class="card-title">📊 ${pickedBranch ? `${pickedBranch.districtName} Gider Dağılımı` : 'Toplam Gider Kalemleri Dağılımı (Malzeme vs İşletme vs Aile)'}</div>
            </div>
          </div>
          ${ChartRenderer.renderSegmentedBar([
            { label: 'Et, Lavaş & Malzeme Tedariki', subLabel: `${totalIngCost.toLocaleString('tr-TR')} ₺`, value: Math.max(1, totalIngCost), color: '#f68773' },
            { label: 'Dükkan Kira, Maaş & Bakım', subLabel: `${totalOpCost.toLocaleString('tr-TR')} ₺`, value: Math.max(1, totalOpCost), color: '#f5c76b' },
            ...(pickedBranch
              ? []
              : [{ label: 'Aile & Ev Geçim Masrafları', subLabel: `${totalFamCost.toLocaleString('tr-TR')} ₺`, value: Math.max(1, totalFamCost), color: '#63b3ed' }])
          ])}
        </div>

        <div class="game-card" style="margin-bottom:18px;">
          <div class="card-head">
            <div>
              <span class="card-kicker">ZİNCİR & ŞUBE PERFORMANS ANALİZİ</span>
              <div class="card-title">🏪 Şube ve Bayilerin Günlük Ciro / Gider / Net Kâr Karşılaştırması</div>
            </div>
          </div>
          ${ChartRenderer.renderBranchComparisonChart(st.branches)}
        </div>

        <div class="dashboard-2col">
          <div class="game-card">
            <div class="card-head">
              <div>
                <span class="card-kicker">GELİR & GİDER EĞRİSİ</span>
                <div class="card-title">📈 ${pickedBranch ? `${pickedBranch.districtName} — ` : ''}Günlük Ciro, Gider ve Net Kâr Grafiği</div>
              </div>
            </div>
            ${ChartRenderer.renderProfitLineChart(activeHistory)}
          </div>

          <div class="game-card">
            <div class="card-head">
              <div>
                <span class="card-kicker">MAKRO EKONOMİ & TRAFİK</span>
                <div class="card-title">📊 ${pickedBranch ? `${pickedBranch.districtName} — ` : ''}Müşteri Sayısı & Enflasyon Trendi</div>
              </div>
            </div>
            ${ChartRenderer.renderInflationTrendChart(activeHistory)}
          </div>
        </div>

        <div class="dashboard-2col">
          <div class="game-card">
            <div class="card-title">💬 "MahalleYorum & DönerSepeti" Müşteri Yorumları</div>
            <div style="display:flex;flex-direction:column;gap:8px;max-height:280px;overflow-y:auto;" data-inner-scroll="ledger-reviews">
              ${st.reviews
                .map(
                  (r) => `
                <div style="padding:10px 12px;background:var(--bg-row);border:1px solid var(--border-color);border-radius:8px;font-size:0.82rem;">
                  <div style="display:flex;justify-content:space-between;font-weight:800;margin-bottom:3px;">
                    <span>@${r.author} (${r.customerType.toUpperCase()}) • Gün ${r.day}</span>
                    <span style="color:#f5c76b;">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
                  </div>
                  <div style="color:var(--text-secondary);">"${r.comment}"</div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="game-card">
            <div class="card-title">🏆 Esnaf Başarımları & Rozetler (${st.unlockedAchievements.length}/${ACHIEVEMENTS.length})</div>
            <div style="display:flex;flex-direction:column;gap:8px;max-height:280px;overflow-y:auto;" data-inner-scroll="ledger-achievements">
              ${ACHIEVEMENTS.map((ach) => {
                const unlocked = st.unlockedAchievements.includes(ach.id);
                return `
                  <div style="padding:10px 12px;background:var(--bg-row);border:1px solid var(--border-color);border-radius:8px;display:flex;justify-content:space-between;align-items:center;opacity:${unlocked ? '1' : '0.55'};">
                    <div>
                      <div style="font-weight:800;font-size:0.86rem;">${ach.icon} ${ach.title}</div>
                      <div style="font-size:0.76rem;color:var(--text-secondary);">${ach.description}</div>
                    </div>
                    <span class="badge ${unlocked ? 'badge-success' : 'badge-neutral'}">
                      ${unlocked ? '✓ Kazanıldı' : `+${ach.rewardCash} ₺`}
                    </span>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>

        <div class="game-card">
          <div class="card-title">📜 Nesiller Boyu Dükkan & Aile Hikayesi (Hayat Özeti)</div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${st.storyLog
              .slice()
              .reverse()
              .map(
                (log) => `
              <div style="padding:9px 12px;background:var(--bg-row);border-left:3px solid var(--accent-secondary);border-radius:6px;font-size:0.83rem;">
                <strong>[Gün ${log.day}] ${log.title}:</strong> ${log.text}
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      </div>
    `;

    container.querySelector('#sel-ledger-branch-scope')?.addEventListener('change', (e) => {
      this.selectedBranchScope = (e.target as HTMLSelectElement).value || 'all';
      this.render(container, engine, onOpenLifeSummary);
    });

    container.querySelector('#btn-ledger-life-summary')?.addEventListener('click', () => {
      onOpenLifeSummary?.();
    });

    I18n.translateDOM(container);
  }
}
