// ============================================================================
// MODÜLER SEKME BİLEŞENİ: StreetTab.ts
// 1-2 Şubede: Her şubenin kendine özel yerel mahalle esnafı ve sokak diyaloğu.
// 3+ Şubede: Yerel esnaf ilişkileri Şube Müdürlerine devredilir; oyuncu Üst Sınıf /
// Ulusal İş Konseyi (Belediye, AVM CEO, Et Kombinası, Banka, Medya, Ticaret Odası) ile görüşür.
// ============================================================================

import type { GameState } from '../../types/index.ts';
import type { UIManager } from '../UIManager.ts';
import { bus } from '../../core/EventBus.ts';
import { ChartRenderer } from '../../render/ChartRenderer.ts';
import {
  STREET_NPCS,
  ELITE_NPCS,
  createInitialNpcStateMap,
  getLocalizedStreetNpcLabel
} from '../../data/npcs.ts';
import { BranchSystem } from '../../core/BranchSystem.ts';

export class StreetTab {
  private static selectedEliteNpcId: string = ELITE_NPCS[0].id;

  public static render(ui: UIManager, container: HTMLElement): void {
    const st: GameState = ui.engine.state;
    const isExecutiveMode = (st.branches?.length || 1) >= 3;

    if (isExecutiveMode) {
      this.renderExecutiveCouncil(ui, container);
    } else {
      this.renderBranchLocalStreet(ui, container);
    }
  }

  /**
   * 3+ Şube: Üst Sınıf / Ulusal İş Konseyi (Yerel mahalle ilişkileri müdürlere devredilmiştir)
   */
  private static renderExecutiveCouncil(ui: UIManager, container: HTMLElement): void {
    const st: GameState = ui.engine.state;
    if (!st.eliteNpcs) {
      st.eliteNpcs = createInitialNpcStateMap(ELITE_NPCS, 52, 3);
    }
    if (!st.eliteFeed) st.eliteFeed = [];

    const selectedNpc = ELITE_NPCS.find((n) => n.id === this.selectedEliteNpcId) || ELITE_NPCS[0];
    const selectedState = st.eliteNpcs[selectedNpc.id] || {
      id: selectedNpc.id,
      relation: 52,
      shopHealth: 90,
      hasActiveDeal: false,
      partnerShare: 0,
      talkedToday: false
    };
    st.eliteNpcs[selectedNpc.id] = selectedState;

    const dlg = selectedNpc.dialogues[0];
    const shareCost10 = Math.round(selectedNpc.partnerBaseValuation * st.finance.inflationIndex * 0.10);
    const estDailyDiv10 = Math.round(selectedNpc.dailyDividendBase * st.finance.inflationIndex * 0.10);

    const colors = ['#f5c76b', '#63b3ed', '#f68773', '#38d39f', '#b794f4', '#fbd38d'];
    const councilSlices = ELITE_NPCS.map((npc, i) => ({
      label: npc.shopType,
      subLabel: `Güven %${st.eliteNpcs?.[npc.id]?.relation || 52}`,
      value: Math.max(10, (st.eliteNpcs?.[npc.id]?.relation || 52) + (st.eliteNpcs?.[npc.id]?.partnerShare || 0) * 2),
      color: colors[i % colors.length]
    }));

    const activeDealsCount = Object.values(st.eliteNpcs).filter((n) => n.hasActiveDeal).length;
    const activePartnersCount = Object.values(st.eliteNpcs).filter((n) => n.partnerShare > 0).length;
    const companyBranches = st.branches.filter((b) => !b.isFranchise);

    container.innerHTML = `
      <div class="panel-scroll">
        <!-- MÜDÜRLERE DEVREDİLEN YEREL ESNAF ÖZETİ -->
        <div class="game-card" style="margin-bottom:16px;border-color:var(--sky);background:rgba(99,179,237,0.06);">
          <div class="card-head">
            <div>
              <span class="card-kicker" style="color:var(--sky);">👔 DELEGASYON AKTİF (${st.branches.length} ŞUBE • HOLDİNG & MÜDÜR DÖNEMİ)</span>
              <div class="card-title">Yerel Mahalle & Esnaf İlişkileri Artık Şube Müdürlerinizin Sorumluluğunda!</div>
              <div class="card-subtitle">
                3+ şubeye ulaştığınız için mahalle kasabı, fırıncı ve çay ocağı ilişkilerini şubelerdeki müdürleriniz otomatik yürütüyor. Siz artık aşağıdaki <strong>Üst Sınıf İş & Protokol Konseyi</strong> ile zincir ölçeğinde stratejik anlaşmalar kuruyorsunuz.
              </div>
            </div>
            <span class="badge badge-info">👔 Müdürler Devraldı</span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${companyBranches
              .map((b) => {
                const mgr = st.chainManagement?.managers?.find(
                  (m) => m.id === b.managerId || (m.level === 'sube' && m.assignedId === b.id)
                );
                return `
                  <span class="badge ${mgr ? 'badge-success' : 'badge-warning'}">
                    🏪 ${b.districtName}: ${mgr ? `👔 ${mgr.name} (Mahalle Uyumlu)` : '⚠️ Müdür Atanmadı (Genel Merkezden Atayın)'}
                  </span>
                `;
              })
              .join('')}
          </div>
        </div>

        <!-- ÜST SINIF İŞ KONSEYİ TABLOSU -->
        <div class="game-card" style="margin-bottom:18px;border-color:var(--accent-secondary);">
          <div class="card-head">
            <div>
              <span class="card-kicker">🏛️ ÜST SINIF İLİŞKİLER & ULUSAL İŞ KONSEYİ • ${ELITE_NPCS.length} STRATEJİK KURUM</span>
              <div class="card-title">Belediye, AVM Holdingi, Et Kombinası, Banka, Ulusal Medya ve Ticaret Odası</div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <span class="badge badge-success">🤝 Stratejik Protokol: ${activeDealsCount}/${ELITE_NPCS.length}</span>
              <span class="badge badge-warning">💎 Kurumsal Ortaklık: ${activePartnersCount}</span>
            </div>
          </div>

          ${ChartRenderer.renderSegmentedBar(councilSlices)}

          <div class="exec-row-list" style="margin-top:6px;">
            ${ELITE_NPCS.map((npc, idx) => {
              const ns = st.eliteNpcs?.[npc.id] || { relation: 52, shopHealth: 90, hasActiveDeal: false, partnerShare: 0 };
              const col = colors[idx % colors.length];
              const valuation = Math.round(npc.partnerBaseValuation * st.finance.inflationIndex);
              const myDividend = Math.round(npc.dailyDividendBase * st.finance.inflationIndex * (ns.partnerShare / 100));
              const isSelected = npc.id === selectedNpc.id;

              return `
                <div class="exec-row" style="${isSelected ? 'border-color:var(--accent-secondary);background:var(--bg-row-hover);' : ''}">
                  <div class="exec-row-entity">
                    <span class="exec-accent-bar" style="background:${col};"></span>
                    <div>
                      <div class="exec-entity-title">
                        ${npc.icon} ${npc.name} • ${npc.shopName}
                        ${ns.hasActiveDeal ? `<span class="badge badge-success" style="margin-left:6px;">Protokol Aktif</span>` : ''}
                      </div>
                      <div class="exec-entity-sub">${npc.shopType} • ${npc.dealOffer.title}</div>
                    </div>
                  </div>

                  <div class="exec-big-pct" style="color:${col};" title="Kurumsal İtibar & Güven">
                    %${ns.relation}
                  </div>

                  <div class="exec-metric-col">
                    <span class="exec-metric-label">KURUM DEĞERİ</span>
                    <span class="exec-metric-val">${npc.canPartner ? `${valuation.toLocaleString('tr-TR')} ₺` : 'Kamu / Konsey'}</span>
                  </div>

                  <div class="exec-metric-col">
                    <span class="exec-metric-label">HİSSE PAYIN</span>
                    <span class="exec-metric-val" style="color:var(--accent-secondary);">${npc.canPartner ? `%${ns.partnerShare} Hisse` : 'Protokol'}</span>
                  </div>

                  <div class="exec-metric-col">
                    <span class="exec-metric-label">GÜNLÜK TEMETTÜ</span>
                    <span class="exec-metric-val" style="color:var(--emerald);">${npc.canPartner ? `+${myDividend.toLocaleString('tr-TR')} ₺/gün` : 'Zincir Avantajı'}</span>
                  </div>

                  <div>
                    <div class="exec-dual-bar">
                      <div style="width:${Math.min(45, ns.partnerShare + 15)}%;background:#f5c76b;"></div>
                      <div style="width:${Math.max(20, ns.relation - 20)}%;background:#38d39f;"></div>
                    </div>
                  </div>

                  <div style="display:flex;gap:6px;">
                    <button class="btn ${isSelected ? 'btn-primary' : ''} btn-sm" data-pick-elite="${npc.id}">
                      🏛️ Görüş
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="dashboard-2col">
          <div class="game-card">
            <div class="card-head">
              <div>
                <span class="card-kicker">ÜST DÜZEY PROTOKOL & YÖNETİM KURULU GÖRÜŞMESİ</span>
                <div class="card-title">${selectedNpc.icon} ${selectedNpc.name} (${selectedNpc.shopName})</div>
                <div class="card-subtitle">${selectedNpc.backstory}</div>
              </div>
              <span class="badge ${selectedState.relation >= 68 ? 'badge-success' : 'badge-warning'}">
                Kurumsal Güven: %${selectedState.relation}
              </span>
            </div>

            <div style="background:var(--bg-input);border-left:4px solid var(--accent-secondary);padding:13px 15px;border-radius:8px;font-size:0.9rem;line-height:1.5;">
              <div style="font-size:0.72rem;font-weight:900;color:var(--accent-secondary);text-transform:uppercase;margin-bottom:4px;">
                ${selectedNpc.name} Diyor Ki:
              </div>
              "${selectedState.lastDialogueReply || dlg.greeting}"
            </div>

            <div style="display:flex;flex-direction:column;gap:8px;">
              ${dlg.options
                .map(
                  (opt, idx) => `
                <button class="btn" style="justify-content:space-between;text-align:left;padding:10px 14px;border-radius:10px;" data-elite-opt="${idx}">
                  <span>✍️ "${opt.text}"</span>
                  <span class="badge badge-info">+${opt.relationDelta} Güven</span>
                </button>
              `
                )
                .join('')}
            </div>

            <div style="background:var(--bg-row);padding:12px 14px;border-radius:10px;border:1px solid var(--border-color);display:flex;flex-direction:column;gap:8px;margin-top:4px;">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
                <span style="font-weight:800;font-size:0.88rem;">🏛️ Stratejik Protokol: ${selectedNpc.dealOffer.title}</span>
                ${
                  selectedState.hasActiveDeal
                    ? `<span class="badge badge-success">✓ Protokol Yürürlükte</span>`
                    : `<span class="badge badge-neutral">Şart: %${selectedNpc.dealOffer.minRelation} Güven</span>`
                }
              </div>
              <div style="font-size:0.8rem;color:var(--text-secondary);">${selectedNpc.dealOffer.description}</div>

              ${
                selectedNpc.canPartner
                  ? `
                <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--border-color);padding-top:8px;margin-top:4px;flex-wrap:wrap;gap:8px;">
                  <div style="font-size:0.8rem;">
                    %10 Holding Hisse Bedeli: <strong>${shareCost10.toLocaleString('tr-TR')} ₺</strong> (Günlük Temettü: <strong style="color:var(--emerald);">+${estDailyDiv10.toLocaleString('tr-TR')} ₺</strong>)
                  </div>
                  <button class="btn btn-primary btn-sm" id="btn-buy-elite-share" ${selectedState.partnerShare >= 50 ? 'disabled' : ''}>
                    ${selectedState.partnerShare >= 50 ? 'Maksimum Pay (%50)' : `💎 +%10 Hisse Al (${shareCost10.toLocaleString('tr-TR')} ₺)`}
                  </button>
                </div>
              `
                  : ''
              }
            </div>
          </div>

          <div class="game-card">
            <div class="card-head">
              <div>
                <span class="card-kicker">KURUMSAL LOBİ & PROTOKOL GÜNLÜĞÜ</span>
                <div class="card-title">📜 Üst Düzey İş Konseyi Görüşme Akışı</div>
                <div class="card-subtitle">Tüm zinciri etkileyen ulusal anlaşmalar ve iş dünyası etkinlikleri</div>
              </div>
            </div>

            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-primary btn-sm" id="btn-elite-gala">
                🥂 İş Konseyi Gala Yemeği Ver (${Math.round(5500 * st.finance.inflationIndex).toLocaleString('tr-TR')} ₺ • +5 Tüm Konsey Güven)
              </button>
              <button class="btn btn-sm" id="btn-elite-charity">
                🎓 Ulusal Aşçılık & Gençlik Vakfı Bağışı (${Math.round(7000 * st.finance.inflationIndex).toLocaleString('tr-TR')} ₺ • +6 Ülke İtibarı)
              </button>
            </div>

            <div data-inner-scroll="elite-feed" style="display:flex;flex-direction:column;gap:8px;max-height:330px;overflow-y:auto;padding-right:4px;">
              ${(st.eliteFeed || [])
                .map(
                  (item) => `
                <div style="background:var(--bg-row);border:1px solid var(--border-color);border-left:4px solid ${
                  item.tone === 'good' ? 'var(--emerald)' : item.tone === 'warn' ? 'var(--accent-secondary)' : 'var(--sky)'
                };padding:10px 13px;border-radius:8px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                    <span style="font-weight:800;font-size:0.86rem;">
                      ${item.speaker} <span style="color:var(--text-muted);font-weight:700;">• ${item.role} (${item.timeLabel})</span>
                    </span>
                    <span class="badge ${item.tone === 'good' ? 'badge-success' : 'badge-info'}">${item.impactLabel}</span>
                  </div>
                  <div style="font-size:0.83rem;color:var(--text-secondary);line-height:1.4;">"${item.text}"</div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-pick-elite]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = (btn as HTMLElement).getAttribute('data-pick-elite');
        if (id) {
          this.selectedEliteNpcId = id;
          ui.renderActiveTab(true);
        }
      });
    });

    container.querySelectorAll('[data-elite-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number((btn as HTMLElement).getAttribute('data-elite-opt'));
        const opt = dlg.options[idx];
        if (!opt) return;

        if (opt.cashCost) {
          const scaled = Math.round(opt.cashCost * st.finance.inflationIndex);
          if (st.finance.cash < scaled) {
            ui.showToast('Yetersiz Nakit', `${scaled.toLocaleString('tr-TR')} ₺ gerekli.`, 'warning');
            return;
          }
          st.finance.cash -= scaled;
          st.finance.todayStats.operatingCost += scaled;
        }
        if (opt.energyCost) {
          if (st.player.energy < opt.energyCost) {
            ui.showToast('Yorgunsun Patron!', 'Toplantı için yeterli enerjin kalmadı.', 'warning');
            return;
          }
          st.player.energy -= opt.energyCost;
        }

        selectedState.relation = Math.min(100, selectedState.relation + opt.relationDelta);
        selectedState.lastDialogueReply = opt.reply;

        st.eliteFeed!.unshift({
          id: 'ef_dlg_' + Date.now(),
          timeLabel: ui.formatClock(st.time.minuteOfDay),
          speaker: selectedNpc.name,
          role: selectedNpc.shopName,
          text: opt.reply,
          impactLabel: `+${opt.relationDelta} Güven`,
          tone: 'good'
        });

        if (opt.specialAction === 'activate_deal' || selectedState.relation >= selectedNpc.dealOffer.minRelation) {
          if (selectedState.relation >= selectedNpc.dealOffer.minRelation && !selectedState.hasActiveDeal) {
            selectedState.hasActiveDeal = true;
            st.reputation.countryReputation = Math.min(100, st.reputation.countryReputation + 4);
            ui.showToast('Stratejik Protokol İmzalandı! 🏛️', `${selectedNpc.name}: ${selectedNpc.dealOffer.title} tüm zincirde aktif oldu!`, 'success');
          }
        }

        bus.emit('state:updated', st);
      });
    });

    container.querySelector('#btn-buy-elite-share')?.addEventListener('click', () => {
      if (selectedState.relation < 60) {
        ui.showToast('Güven Yetersiz', `${selectedNpc.name} ile ortaklık için güven puanı en az %60 olmalı.`, 'warning');
        return;
      }
      if (st.finance.cash < shareCost10) {
        ui.showToast('Yetersiz Sermaye', `${shareCost10.toLocaleString('tr-TR')} ₺ gerekli.`, 'warning');
        return;
      }
      st.finance.cash -= shareCost10;
      selectedState.partnerShare = Math.min(50, selectedState.partnerShare + 10);
      selectedState.relation = Math.min(100, selectedState.relation + 8);
      st.eliteFeed!.unshift({
        id: 'ef_part_' + Date.now(),
        timeLabel: ui.formatClock(st.time.minuteOfDay),
        speaker: selectedNpc.name,
        role: selectedNpc.shopName,
        text: `Hayırlı olsun! ${selectedNpc.shopName} kurumsal ortaklık payınız %${selectedState.partnerShare} oldu.`,
        impactLabel: `%${selectedState.partnerShare} Hisse`,
        tone: 'good'
      });
      ui.showToast('Kurumsal Ortaklık! 💎', `${selectedNpc.shopName} hisse payınız %${selectedState.partnerShare} oldu!`, 'success');
      bus.emit('state:updated', st);
    });

    container.querySelector('#btn-elite-gala')?.addEventListener('click', () => {
      const cost = Math.round(5500 * st.finance.inflationIndex);
      if (st.finance.cash < cost) {
        ui.showToast('Yetersiz Bakiye', `${cost.toLocaleString('tr-TR')} ₺ gerekli.`, 'warning');
        return;
      }
      st.finance.cash -= cost;
      st.finance.todayStats.operatingCost += cost;
      for (const npc of ELITE_NPCS) {
        if (st.eliteNpcs?.[npc.id]) {
          st.eliteNpcs[npc.id].relation = Math.min(100, st.eliteNpcs[npc.id].relation + 5);
        }
      }
      st.eliteFeed!.unshift({
        id: 'ef_gala_' + Date.now(),
        timeLabel: ui.formatClock(st.time.minuteOfDay),
        speaker: 'Üst Düzey İş Konseyi',
        role: 'Gala Gecesi',
        text: 'Düzenlediğiniz prestijli gastronomi galası tüm iş dünyasından tam not aldı!',
        impactLabel: '+5 Tüm Konsey Güven',
        tone: 'good'
      });
      ui.showToast('Konsey Galası Başarılı 🥂', 'Tüm Üst Sınıf Konsey üyeleriyle güveniniz +5 arttı!', 'success');
      bus.emit('state:updated', st);
    });

    container.querySelector('#btn-elite-charity')?.addEventListener('click', () => {
      const cost = Math.round(7000 * st.finance.inflationIndex);
      if (st.finance.cash < cost) {
        ui.showToast('Yetersiz Bakiye', `${cost.toLocaleString('tr-TR')} ₺ gerekli.`, 'warning');
        return;
      }
      st.finance.cash -= cost;
      st.finance.todayStats.operatingCost += cost;
      st.reputation.countryReputation = Math.min(100, st.reputation.countryReputation + 6);
      st.eliteFeed!.unshift({
        id: 'ef_char_' + Date.now(),
        timeLabel: ui.formatClock(st.time.minuteOfDay),
        speaker: 'Ulusal Aşçılık & Gençlik Vakfı',
        role: 'Sosyal Sorumluluk',
        text: 'Genç aşçılar için yaptığınız burs ve mutfak bağışı ulusal basında geniş yer buldu!',
        impactLabel: '+6 Ülke İtibarı',
        tone: 'good'
      });
      ui.showToast('Ulusal Vakıf Bağışı 🎓', 'Türkiye genelinde marka itibarınız +6 yükseldi!', 'success');
      bus.emit('state:updated', st);
    });
  }

  /**
   * 1-2 Şube: Her şubenin kendine özgü yerel mahalle esnafı ve sokak diyaloğu.
   */
  private static renderBranchLocalStreet(ui: UIManager, container: HTMLElement): void {
    const st: GameState = ui.engine.state;
    const activeBranch = st.branches?.find((b) => b.id === st.activeBranchId) || st.branches?.[0];
    const distName = activeBranch?.districtName || st.player.city;
    const isHq = activeBranch ? activeBranch.isHeadquarters : true;

    const selectedNpc = STREET_NPCS.find((n) => n.id === ui.selectedStreetNpcId) || STREET_NPCS[0];
    const selectedLabel = getLocalizedStreetNpcLabel(selectedNpc, distName, isHq);
    const selectedState = st.npcs[selectedNpc.id];
    const dlg = selectedNpc.dialogues[0];
    const shareCost10 = Math.round(selectedNpc.partnerBaseValuation * st.finance.inflationIndex * 0.10);
    const estDailyDiv10 = Math.round(selectedNpc.dailyDividendBase * st.finance.inflationIndex * 0.10);

    const streetColors = ['#f5c76b', '#38d39f', '#63b3ed', '#f68773', '#b794f4', '#4fd1c5', '#fbd38d'];
    const streetSlices = STREET_NPCS.slice(0, 5).map((npc, i) => {
      const lbl = getLocalizedStreetNpcLabel(npc, distName, isHq);
      return {
        label: lbl.shopName,
        subLabel: `İlişki ${st.npcs[npc.id]?.relation || 50}`,
        value: Math.max(10, (st.npcs[npc.id]?.relation || 50) + (st.npcs[npc.id]?.partnerShare || 0) * 2),
        color: streetColors[i % streetColors.length]
      };
    });

    const activeDealsCount = Object.values(st.npcs).filter((n) => n.hasActiveDeal).length;
    const activePartnersCount = Object.values(st.npcs).filter((n) => n.partnerShare > 0).length;

    container.innerHTML = `
      <div class="panel-scroll">
        <!-- ŞUBE BAZLI MAHALLE BARI (1-2 Şubede Her Şubenin Kendi Esnafı Ayrıdır) -->
        <div class="game-card" style="margin-bottom:14px;padding:11px 14px;border-color:var(--accent-primary);">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div>
              <div style="font-weight:900;font-size:0.9rem;color:var(--accent-secondary);">
                📍 Şube Bazlı Mahalle Esnafı: ${activeBranch ? `${activeBranch.provinceName} • ${activeBranch.districtName}` : st.player.city}
              </div>
              <div style="font-size:0.76rem;color:var(--text-secondary);">
                Her şubenizin kendi mahalle esnafı ayrıdır. <strong>3+ şubeye</strong> ulaştığınızda yerel ilişkileri şube müdürleriniz devralır ve siz <strong>Üst Sınıf İş Konseyi</strong>'ne geçersiniz!
              </div>
            </div>
            ${
              st.branches.length > 1
                ? `<div style="display:flex;gap:6px;flex-wrap:wrap;">
                    ${st.branches
                      .map(
                        (b) => `
                      <button class="btn btn-sm ${b.id === st.activeBranchId ? 'btn-primary' : 'btn-outline'}" data-street-switch-branch="${b.id}">
                        🏪 ${b.districtName} Esnafı
                      </button>
                    `
                      )
                      .join('')}
                  </div>`
                : `<span class="badge badge-info">1/3 Şube • Usta Dönemi</span>`
            }
          </div>
        </div>

        <div class="game-card" style="margin-bottom:18px;">
          <div class="card-head">
            <div>
              <span class="card-kicker">MAHALLE ESNAF MECLİSİ (${distName.toUpperCase()}) • ${STREET_NPCS.length} KOMŞU DÜKKAN</span>
              <div class="card-title">Komşu Esnaflar, Tedarik Anlaşmaları ve Ortaklık Payları</div>
            </div>
            <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
              <span class="badge badge-success">🤝 Aktif Anlaşma: ${activeDealsCount}</span>
              <span class="badge badge-warning">👑 Ortak Olunan Dükkan: ${activePartnersCount}</span>
            </div>
          </div>

          ${ChartRenderer.renderSegmentedBar(streetSlices)}

          <div class="exec-row-list" style="margin-top:6px;">
            ${STREET_NPCS.map((npc, idx) => {
              const lbl = getLocalizedStreetNpcLabel(npc, distName, isHq);
              const ns = st.npcs[npc.id];
              const col = streetColors[idx % streetColors.length];
              const valuation = Math.round(npc.partnerBaseValuation * st.finance.inflationIndex);
              const myDividend = Math.round(npc.dailyDividendBase * st.finance.inflationIndex * (ns.partnerShare / 100));
              const isSelected = npc.id === selectedNpc.id;

              return `
                <div class="exec-row" style="${isSelected ? 'border-color:var(--accent-secondary);background:var(--bg-row-hover);' : ''}">
                  <div class="exec-row-entity">
                    <span class="exec-accent-bar" style="background:${col};"></span>
                    <div>
                      <div class="exec-entity-title">
                        ${npc.icon} ${lbl.name} • ${lbl.shopName}
                        ${ns.hasActiveDeal ? `<span class="badge badge-success" style="margin-left:6px;">Anlaşmalı</span>` : ''}
                      </div>
                      <div class="exec-entity-sub">${npc.shopType} • ${npc.dealOffer.title}</div>
                    </div>
                  </div>

                  <div class="exec-big-pct" style="color:${col};" title="Esnaf Dostluk & Güven Oranı">
                    %${ns.relation}
                  </div>

                  <div class="exec-metric-col">
                    <span class="exec-metric-label">DÜKKAN DEĞERİ</span>
                    <span class="exec-metric-val">${valuation.toLocaleString('tr-TR')} ₺</span>
                  </div>

                  <div class="exec-metric-col">
                    <span class="exec-metric-label">ORTAKLIK PAYIN</span>
                    <span class="exec-metric-val" style="color:var(--accent-secondary);">%${ns.partnerShare} Hisse</span>
                  </div>

                  <div class="exec-metric-col">
                    <span class="exec-metric-label">GÜNLÜK KÂR PAYI</span>
                    <span class="exec-metric-val" style="color:var(--emerald);">+${myDividend.toLocaleString('tr-TR')} ₺/gün</span>
                  </div>

                  <div>
                    <div class="exec-dual-bar" title="İlişki: %${ns.relation} / Dükkan Sağlığı: %${ns.shopHealth}">
                      <div style="width:${Math.min(45, ns.partnerShare + 15)}%;background:#f5c76b;"></div>
                      <div style="width:${Math.max(20, ns.relation - 20)}%;background:#38d39f;"></div>
                    </div>
                  </div>

                  <div style="display:flex;gap:6px;">
                    <button class="btn ${isSelected ? 'btn-primary' : ''} btn-sm" data-pick-npc="${npc.id}">
                      💬 Yazılı Görüş
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="dashboard-2col">
          <div class="game-card">
            <div class="card-head">
              <div>
                <span class="card-kicker">YAZILI ESNAF GÖRÜŞMESİ & MÜZAKERE (${distName})</span>
                <div class="card-title">${selectedNpc.icon} ${selectedLabel.name} (${selectedLabel.shopName})</div>
                <div class="card-subtitle">${selectedNpc.backstory}</div>
              </div>
              <span class="badge ${selectedState.relation >= 65 ? 'badge-success' : 'badge-warning'}">
                Dostluk & Güven: %${selectedState.relation}
              </span>
            </div>

            <div style="background:var(--bg-input);border-left:4px solid var(--accent-secondary);padding:13px 15px;border-radius:8px;font-size:0.9rem;line-height:1.5;">
              <div style="font-size:0.72rem;font-weight:900;color:var(--accent-secondary);text-transform:uppercase;margin-bottom:4px;">
                ${selectedLabel.name} Diyor Ki:
              </div>
              "${selectedState.lastDialogueReply || dlg.greeting}"
            </div>

            <div style="display:flex;flex-direction:column;gap:8px;">
              ${dlg.options
                .map(
                  (opt, idx) => `
                <button class="btn" style="justify-content:space-between;text-align:left;padding:10px 14px;border-radius:10px;" data-npc-opt="${idx}">
                  <span>✍️ "${opt.text}"</span>
                  <span class="badge badge-info">+${opt.relationDelta} Güven</span>
                </button>
              `
                )
                .join('')}
            </div>

            <div style="background:var(--bg-row);padding:12px 14px;border-radius:10px;border:1px solid var(--border-color);display:flex;flex-direction:column;gap:8px;margin-top:4px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-weight:800;font-size:0.88rem;">🤝 Özel Ticari Anlaşma: ${selectedNpc.dealOffer.title}</span>
                ${
                  selectedState.hasActiveDeal
                    ? `<span class="badge badge-success">✓ Anlaşma Yürürlükte</span>`
                    : `<span class="badge badge-neutral">Şart: %${selectedNpc.dealOffer.minRelation} Güven</span>`
                }
              </div>
              <div style="font-size:0.8rem;color:var(--text-secondary);">${selectedNpc.dealOffer.description}</div>

              ${
                selectedNpc.canPartner
                  ? `
                <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--border-color);padding-top:8px;margin-top:4px;flex-wrap:wrap;gap:8px;">
                  <div style="font-size:0.8rem;">
                    %10 Ortaklık Bedeli: <strong>${shareCost10.toLocaleString('tr-TR')} ₺</strong> (Günlük Kâr Payı: <strong style="color:var(--emerald);">+${estDailyDiv10.toLocaleString('tr-TR')} ₺</strong>)
                  </div>
                  <button class="btn btn-primary btn-sm" id="btn-buy-npc-share" ${selectedState.partnerShare >= 50 ? 'disabled' : ''}>
                    ${selectedState.partnerShare >= 50 ? 'Maksimum Ortaklık (%50)' : `👑 +%10 Hisse Al (${shareCost10.toLocaleString('tr-TR')} ₺)`}
                  </button>
                </div>
              `
                  : ''
              }
            </div>
          </div>

          <div class="game-card">
            <div class="card-head">
              <div>
                <span class="card-kicker">MAHALLE HALKI & SOKAK GÜNLÜĞÜ (${distName})</span>
                <div class="card-title">📜 Sokak Sakinleri ve Esnafla Yazılı Diyalog Akışı</div>
                <div class="card-subtitle">Bu şubenin mahalle halkıyla kurduğunuz etkileşimler itibarınızı ve müşteri sadakatini belirler</div>
              </div>
            </div>

            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-primary btn-sm" id="btn-street-tea">
                ☕ Esnaf Kahvesine & Sokak Halkına Çay İkram Et (${Math.round(350 * st.finance.inflationIndex)} ₺ • +Tüm Esnaf Güven)
              </button>
              <button class="btn btn-sm" id="btn-street-askma">
                🥖 Mahalledeki Öğrencilere Askıda Dürüm Bırak (${Math.round(600 * st.finance.inflationIndex)} ₺ • +5 İtibar)
              </button>
            </div>

            <div data-inner-scroll="street-feed" style="display:flex;flex-direction:column;gap:8px;max-height:330px;overflow-y:auto;padding-right:4px;">
              ${(st.streetFeed || [])
                .map(
                  (item) => `
                <div style="background:var(--bg-row);border:1px solid var(--border-color);border-left:4px solid ${
                  item.tone === 'good' ? 'var(--emerald)' : item.tone === 'warn' ? 'var(--accent-secondary)' : 'var(--sky)'
                };padding:10px 13px;border-radius:8px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                    <span style="font-weight:800;font-size:0.86rem;">
                      ${item.speaker} <span style="color:var(--text-muted);font-weight:700;">• ${item.role} (${item.timeLabel})</span>
                    </span>
                    <span class="badge ${item.tone === 'good' ? 'badge-success' : 'badge-info'}">${item.impactLabel}</span>
                  </div>
                  <div style="font-size:0.83rem;color:var(--text-secondary);line-height:1.4;">"${item.text}"</div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-street-switch-branch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const bId = (btn as HTMLElement).getAttribute('data-street-switch-branch');
        if (bId && bId !== st.activeBranchId) {
          BranchSystem.switchActiveBranch(st, bId);
          ui.renderMainShell();
        }
      });
    });

    container.querySelectorAll('[data-pick-npc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = (btn as HTMLElement).getAttribute('data-pick-npc');
        if (id) {
          ui.selectedStreetNpcId = id;
          ui.renderActiveTab(true);
        }
      });
    });

    container.querySelectorAll('[data-npc-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number((btn as HTMLElement).getAttribute('data-npc-opt'));
        const opt = dlg.options[idx];
        if (!opt) return;

        if (opt.cashCost) {
          const scaled = Math.round(opt.cashCost * st.finance.inflationIndex);
          if (st.finance.cash < scaled) {
            ui.showToast('Yetersiz Nakit', `${scaled.toLocaleString('tr-TR')} ₺ gerekli.`, 'warning');
            return;
          }
          st.finance.cash -= scaled;
        }
        if (opt.energyCost) {
          if (st.player.energy < opt.energyCost) {
            ui.showToast('Yorgunsun Usta!', 'Görüşme için yeterli enerjin kalmadı.', 'warning');
            return;
          }
          st.player.energy -= opt.energyCost;
        }

        selectedState.relation = Math.min(100, selectedState.relation + opt.relationDelta);
        selectedState.lastDialogueReply = opt.reply;

        st.streetFeed.unshift({
          id: 'sf_dlg_' + Date.now(),
          timeLabel: ui.formatClock(st.time.minuteOfDay),
          speaker: selectedLabel.name,
          role: selectedLabel.shopName,
          text: opt.reply,
          impactLabel: `+${opt.relationDelta} Güven`,
          tone: 'good'
        });

        if (opt.specialAction === 'activate_deal' || selectedState.relation >= selectedNpc.dealOffer.minRelation) {
          if (selectedState.relation >= selectedNpc.dealOffer.minRelation && !selectedState.hasActiveDeal) {
            selectedState.hasActiveDeal = true;
            if (selectedNpc.id === 'cayci_riza') st.shop.reputation = Math.min(100, st.shop.reputation + 8);
            ui.showToast('Esnaf Anlaşması İmzalandı! 🤝', `${selectedLabel.name}: ${selectedNpc.dealOffer.title} aktif oldu!`, 'success');
          }
        }

        BranchSystem.saveActiveToBranch(st);
        ui.engine.checkAchievements();
        bus.emit('state:updated', st);
      });
    });

    container.querySelector('#btn-buy-npc-share')?.addEventListener('click', () => {
      if (selectedState.relation < 55) {
        ui.showToast('Güven Yetersiz', `${selectedLabel.name} ile ortak olmak için güven puanı en az %55 olmalı.`, 'warning');
        return;
      }
      if (st.finance.cash < shareCost10) {
        ui.showToast('Yetersiz Sermaye', `${shareCost10.toLocaleString('tr-TR')} ₺ gerekli.`, 'warning');
        return;
      }
      st.finance.cash -= shareCost10;
      selectedState.partnerShare = Math.min(50, selectedState.partnerShare + 10);
      selectedState.relation = Math.min(100, selectedState.relation + 8);
      st.streetFeed.unshift({
        id: 'sf_part_' + Date.now(),
        timeLabel: ui.formatClock(st.time.minuteOfDay),
        speaker: selectedLabel.name,
        role: selectedLabel.shopName,
        text: `Hayırlı uğurlu olsun ortağım! ${selectedLabel.shopName} kazancının %${selectedState.partnerShare} payı artık her akşam kasana akacak.`,
        impactLabel: `%${selectedState.partnerShare} Ortaklık`,
        tone: 'good'
      });
      BranchSystem.saveActiveToBranch(st);
      ui.engine.checkAchievements();
      ui.showToast('Hayırlı Ortaklık! 👑', `${selectedLabel.shopName} ortaklık payınız %${selectedState.partnerShare} oldu!`, 'success');
      bus.emit('state:updated', st);
    });

    container.querySelector('#btn-street-tea')?.addEventListener('click', () => {
      const cost = Math.round(350 * st.finance.inflationIndex);
      if (st.finance.cash < cost) {
        ui.showToast('Yetersiz Bakiye', `${cost.toLocaleString('tr-TR')} ₺ gerekli.`, 'warning');
        return;
      }
      st.finance.cash -= cost;
      for (const npc of STREET_NPCS) {
        st.npcs[npc.id].relation = Math.min(100, st.npcs[npc.id].relation + 4);
      }
      st.streetFeed.unshift({
        id: 'sf_tea_' + Date.now(),
        timeLabel: ui.formatClock(st.time.minuteOfDay),
        speaker: `${distName} Çay Ocağı`,
        role: `${distName} Esnafı`,
        text: 'Dönerci Ustamızdan bütün sokağa sıcak çay ikramı var! Allah kesene Halil İbrahim bereketi versin komşum.',
        impactLabel: '+4 Tüm Esnaf Güven',
        tone: 'good'
      });
      BranchSystem.saveActiveToBranch(st);
      ui.engine.checkAchievements();
      ui.showToast('Esnafa Çay Dağıtıldı ☕', `${distName} komşu esnaflarıyla ilişkiniz +4 güçlendi!`, 'success');
      bus.emit('state:updated', st);
    });

    container.querySelector('#btn-street-askma')?.addEventListener('click', () => {
      const cost = Math.round(600 * st.finance.inflationIndex);
      if (st.finance.cash < cost) {
        ui.showToast('Yetersiz Bakiye', `${cost.toLocaleString('tr-TR')} ₺ gerekli.`, 'warning');
        return;
      }
      st.finance.cash -= cost;
      st.shop.reputation = Math.min(100, st.shop.reputation + 5);
      st.streetFeed.unshift({
        id: 'sf_ask_' + Date.now(),
        timeLabel: ui.formatClock(st.time.minuteOfDay),
        speaker: `${distName} Muhtarı & Öğrenciler`,
        role: 'Sokak Halkı',
        text: 'Askıda döner panosunu gören bütün mahalleli duygulandı. Esnaflığın parmakla gösteriliyor!',
        impactLabel: '+5 İtibar',
        tone: 'good'
      });
      BranchSystem.saveActiveToBranch(st);
      ui.showToast('Askıda Dürüm Hayrı 🥖', `${distName} halkı gönülden teşekkür etti (+5 İtibar).`, 'success');
      bus.emit('state:updated', st);
    });
  }
}
