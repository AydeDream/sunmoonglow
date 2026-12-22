/**
 * ============================================================================
 * 通讯录模块下线迁移（1.1.8 起）
 * ============================================================================
 * 1.1.7 及更早的账本里可能仍留有通讯录的痕迹：
 *   · state.contacts 集合
 *   · contactXxx 界面状态字段（contactCreateOpen / contactSearchQuery …）
 *   · 回收站里 kind=contact / collection=contacts 的记录
 *   · 上述条目的删除墓碑（deletedIds），不删会导致跨端合并时反复复活
 * 升级到 1.1.8 时在加载阶段一次性清干净，并写入版本标记，之后不再重复扫描。
 * ============================================================================
 */

export const CONTACT_PURGE_VERSION = 1;
export const CONTACT_PURGE_KEY = 'contactsPurgedVersion';

export interface ContactPurgeReport {
  /** 清掉的 contactXxx 字段数量 */
  fields: number;
  /** 清掉的回收站联系人记录数量 */
  trash: number;
  /** 清掉的删除墓碑数量 */
  tombstones: number;
  /** 是否本次真正执行了清理（已清理过则为 false） */
  ran: boolean;
}

/**
 * 就地把通讯录相关记录从账本里剔除。
 * 返回清理数量；已经执行过同一版本的账本直接原样返回。
 */
export function purgeContactArtifacts(state: any): ContactPurgeReport {
  const report: ContactPurgeReport = { fields: 0, trash: 0, tombstones: 0, ran: false };
  if (!state || typeof state !== 'object') return report;
  if (Number(state[CONTACT_PURGE_KEY]) >= CONTACT_PURGE_VERSION) return report;

  const removedIds = new Set<string>();
  const rememberId = (id: any) => {
    if (id !== null && id !== undefined && String(id) !== '') removedIds.add(String(id));
  };

  if (Array.isArray(state.contacts)) state.contacts.forEach((c: any) => rememberId(c?.id));

  for (const key of Object.keys(state)) {
    if (!/^contact/i.test(key)) continue;
    delete state[key];
    report.fields++;
  }

  if (Array.isArray(state.trash)) {
    state.trash = state.trash.filter((entry: any) => {
      const isContact = entry?.kind === 'contact' || entry?.collection === 'contacts';
      if (!isContact) return true;
      rememberId(entry?.itemId);
      report.trash++;
      return false;
    });
  }

  if (state.deletedIds && typeof state.deletedIds === 'object') {
    for (const id of Object.keys(state.deletedIds)) {
      if (!removedIds.has(id)) continue;
      delete state.deletedIds[id];
      report.tombstones++;
    }
  }

  state[CONTACT_PURGE_KEY] = CONTACT_PURGE_VERSION;
  report.ran = true;
  if (report.fields || report.trash || report.tombstones) {
    console.log(
      `[SunMoonGlow] 通讯录模块已下线：清理字段 ${report.fields} 个、回收站记录 ${report.trash} 条、墓碑 ${report.tombstones} 条`,
    );
  }
  return report;
}
