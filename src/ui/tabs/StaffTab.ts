// ============================================================================
// MODÜLER SEKME BİLEŞENİ: StaffTab.ts
// ============================================================================

import type { GameState } from '../../types/index.ts';
import type { UIManager } from '../UIManager.ts';
import { bus } from '../../core/EventBus.ts';
import { SaveManager } from '../../core/SaveManager.ts';
import { ChartRenderer } from '../../render/ChartRenderer.ts';
import { FURNITURE_CATALOG, WALL_STYLES, FLOOR_STYLES, SHOP_UPGRADES } from '../../data/furniture.ts';
import { INGREDIENTS, SUPPLIER_TIERS } from '../../data/ingredients.ts';
import { RECIPES } from '../../data/recipes.ts';
import { STREET_NPCS } from '../../data/npcs.ts';
import { ACHIEVEMENTS, INVESTMENT_CATALOG, LOAN_PACKAGES } from '../../data/achievements.ts';
import { SPECIAL_CALENDAR_DAYS } from '../../data/events.ts';
import { NEIGHBORHOOD_TYPES } from '../../data/scenarios.ts';
import { TURKEY_PROVINCES, getDistrictsForProvince } from '../../data/turkey_map.ts';
import { ReputationSystem } from '../../core/ReputationSystem.ts';
import { QuestSystem } from '../../core/QuestSystem.ts';
import { BranchSystem } from '../../core/BranchSystem.ts';
import { ManagementSystem } from '../../core/ManagementSystem.ts';
import { MANAGEMENT_CONFIG } from '../../data/management.ts';
import { MapRenderer } from '../../render/MapRenderer.ts';

export class StaffTab {
  public static render(ui: UIManager, container: HTMLElement): void {
    const st: GameState = ui.engine.state;
    const candidates = [
      { name: 'Mahmut Usta', role: 'usta' as const, skill: 74, morale: 85, baseSalary: 28000, desc: 'Yaprak döner kesiminde hızlıdır, servis kapasitesini artırır.' },
      { name: 'Seda Kasiyer', role: 'kasiyer' as const, skill: 70, morale: 88, baseSalary: 19500, desc: 'Kasada güler yüzlüdür, kuyruk bekleme süresini azaltır.' },
      { name: 'Çırak Baran', role: 'komi' as const, skill: 62, morale: 90, baseSalary: 16000, desc: 'Masaları anında siler, gün içi hijyen düşüşünü %75 engeller.' },
      { name: 'Motorcu Kaan', role: 'kurye' as const, skill: 78, morale: 84, baseSalary: 22500, desc: 'Sıcak paket servis taşır, online sipariş platformu için şarttır.' }
    ];

    container.innerHTML = `
      <div class="panel-scroll">
        <div class="section-title">
          <div>
            <h2>👨‍🍳 Personel Yönetimi & Online Paket Servis</h2>
            <p style="font-size:0.84rem;color:var(--text-secondary);font-weight:600;">
              Usta, kasiyer, komi ve kurye işe alarak dükkanı büyütün. Maaşlar enflasyon endeksine göre her akşam günlük olarak ödenir.
            </p>
          </div>
        </div>

        <div class="game-card" style="margin-bottom:18px;border-color:var(--accent-primary);">
          <div class="card-head">
            <div>
              <span class="card-kicker">DİJİTAL SİPARİŞ AĞI</span>
              <div class="card-title">📱 "DönerSepeti & MahalleYemek" Online Sipariş Ortaklığı</div>
              <div class="card-subtitle">
                Aktif edildiğinde kuryeniz veya kurye motorunuz varsa her gün %25 ekstra online paket sipariş gelir (%18 platform komisyonu kesilir).
              </div>
            </div>
            <button class="btn ${st.shop.onlineDeliveryEnabled ? 'btn-success' : 'btn-primary'}" id="btn-toggle-online">
              ${st.shop.onlineDeliveryEnabled ? '✓ Online Sipariş AÇIK' : 'Online Siparişi Aktif Et'}
            </button>
          </div>
        </div>

        <div class="dashboard-2col">
          <div>
            <div class="section-title"><span>📋 Dükkanda Çalışan Ekip (${st.staff.length})</span></div>
            ${
              st.staff.length === 0
                ? `<div class="game-card" style="color:var(--text-muted);text-align:center;padding:24px;">Henüz personel almadınız. Sağdaki adaylardan işe alım yapabilirsiniz.</div>`
                : `<div style="display:flex;flex-direction:column;gap:10px;">
                  ${st.staff
                    .map((m) => {
                      const monthlySal = m.isFamily ? 0 : Math.round(m.baseSalary * st.finance.inflationIndex);
                      const rankKey = m.rank || (m.role === 'usta' ? (m.experienceDays >= 12 || m.skill >= 72 ? 'usta' : 'kalfa') : m.role === 'komi' ? 'cirak' : 'kalfa');
                      const rankLabel = rankKey === 'usta' ? '👑 BAŞ USTA' : rankKey === 'kalfa' ? '🔪 KALFA' : rankKey === 'mudur' ? '👔 MÜDÜR' : '🧹 ÇIRAK';
                      const loyaltyVal = m.loyalty ?? (m.isFamily ? 100 : 78);
                      const canPromoteMgr =
                        m.role === 'usta' &&
                        (rankKey === 'usta' ||
                          m.experienceDays >= MANAGEMENT_CONFIG.staffPromotionToManagerMinExp ||
                          m.skill >= MANAGEMENT_CONFIG.staffPromotionToManagerMinSkill);
                      return `
                      <div class="game-card">
                        <div class="card-head">
                          <div>
                            <div class="card-title">
                              ${m.name} (${m.role.toUpperCase()})
                              <span class="badge ${rankKey === 'usta' ? 'badge-warning' : 'badge-info'}" style="margin-left:6px;">${rankLabel}</span>
                            </div>
                            <div class="card-subtitle">
                              Deneyim: ${m.experienceDays} Gün • Sadakat: <strong>%${loyaltyVal}</strong> • ${m.isFamily ? 'Aile Üyesi (Maaşsız)' : `Maaş: ${monthlySal.toLocaleString('tr-TR')} ₺/ay`}
                            </div>
                          </div>
                          <span class="badge badge-info">Ustalık: %${m.skill}</span>
                        </div>
                        <div class="progress-bar"><div class="progress-fill good" style="width:${m.skill}%"></div></div>
                        <div style="display:flex;gap:8px;flex-wrap:wrap;">
                          <button class="btn btn-primary btn-sm" data-train-staff="${m.id}">
                            🎓 Eğitime Gönder (${Math.round(2500 * st.finance.inflationIndex).toLocaleString('tr-TR')} ₺)
                          </button>
                          ${
                            m.role === 'usta'
                              ? `<button class="btn btn-success btn-sm" data-promote-staff-mgr="${m.id}" ${canPromoteMgr ? '' : 'disabled'} title="En az ${MANAGEMENT_CONFIG.staffPromotionToManagerMinExp} gün tecrübe veya %${MANAGEMENT_CONFIG.staffPromotionToManagerMinSkill} ustalık gerekir">
                                  🎖️ Şube Müdürü Yap (%100 Sadakat)
                                </button>`
                              : ''
                          }
                          <button class="btn btn-danger btn-sm" data-fire-staff="${m.id}">İşten Çıkar</button>
                        </div>
                      </div>
                    `;
                    })
                    .join('')}
                </div>`
            }
          </div>

          <div>
            <div class="section-title"><span>🤝 İş Başvurusu Yapan Adaylar</span></div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${candidates
                .map((c, idx) => {
                  const monthly = Math.round(c.baseSalary * st.finance.inflationIndex);
                  const fee = Math.round(monthly * 0.25);
                  return `
                  <div class="game-card">
                    <div class="card-head">
                      <div>
                        <div class="card-title">${c.name} — ${c.role.toUpperCase()}</div>
                        <div class="card-subtitle">${c.desc}</div>
                      </div>
                      <span class="badge badge-warning">${monthly.toLocaleString('tr-TR')} ₺/ay</span>
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <span class="badge badge-info">Başlangıç Yetenek: %${c.skill}</span>
                      <button class="btn btn-primary btn-sm" data-hire-idx="${idx}">
                        ➕ İşe Al (Peşinat: ${fee.toLocaleString('tr-TR')} ₺)
                      </button>
                    </div>
                  </div>
                `;
                })
                .join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#btn-toggle-online')?.addEventListener('click', () => {
      st.shop.onlineDeliveryEnabled = !st.shop.onlineDeliveryEnabled;
      ui.showToast(
        'Online Paket Servis',
        st.shop.onlineDeliveryEnabled
          ? 'DönerSepeti entegrasyonu açıldı! Kuryeniz varsa paket siparişler akacak.'
          : 'Online sipariş kapatıldı.',
        'info'
      );
      bus.emit('state:updated', st);
    });

    container.querySelectorAll('[data-hire-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number((btn as HTMLElement).getAttribute('data-hire-idx'));
        const cand = candidates[idx];
        if (!cand) return;
        const res = ui.engine.hireStaff({
          name: cand.name,
          role: cand.role,
          skill: cand.skill,
          morale: cand.morale,
          baseSalary: cand.baseSalary
        });
        ui.showToast(res.ok ? 'Yeni Personel' : 'İşe Alım Hatası', res.msg, res.ok ? 'success' : 'warning');
      });
    });

    container.querySelectorAll('[data-train-staff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = (btn as HTMLElement).getAttribute('data-train-staff');
        if (id) ui.engine.trainStaff(id);
      });
    });

    container.querySelectorAll('[data-fire-staff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = (btn as HTMLElement).getAttribute('data-fire-staff');
        if (id) ui.engine.fireStaff(id);
      });
    });

    container.querySelectorAll('[data-promote-staff-mgr]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = (btn as HTMLElement).getAttribute('data-promote-staff-mgr');
        if (!id) return;
        // Yönetici bekleyen ilk öz şubeye veya merkeze terfi ettir
        const unmanagedBranch = st.branches.find((b) => !b.isFranchise && !b.managerId && !b.isHeadquarters);
        const res = ManagementSystem.promoteStaffToBranchManager(st, id, unmanagedBranch?.id);
        if (!res.ok) {
          ui.showToast('Terfi Başarısız', res.msg, 'warning');
        }
      });
    });
  }
}
