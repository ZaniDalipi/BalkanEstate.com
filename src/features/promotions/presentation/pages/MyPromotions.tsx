import React from 'react';
import { useMyPromotions } from '../hooks/useMyPromotions';
import PromotedPropertyCard from '../components/card/PromotedPropertyCard';
import PromotionToast from '../components/page/PromotionToast';
import MyPromotionsDialogs from '../components/page/MyPromotionsDialogs';
import { MyPromotionsHeader, PromotionFilterTabs, PromotionStatsCards, PromotionsEmpty } from '../components/page/PromotionsOverview';

const LoadingCards: React.FC = () => (
  <div className="space-y-4">
    {[1, 2, 3].map((i) => (
      <div key={i} className="bg-white rounded-xl border border-neutral-200 p-4 ">
        <div className="flex gap-4">
          <div className="w-24 h-24 bg-neutral-200 rounded-lg" />
          <div className="flex-1 space-y-3">
            <div className="h-4 bg-neutral-200 rounded w-3/4" />
            <div className="h-3 bg-neutral-200 rounded w-1/2" />
            <div className="h-5 bg-neutral-200 rounded w-1/3" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

/** My Account → Promotions: counts, tabs, the promoted listings and their dialogs. */
const MyPromotions: React.FC = () => {
  const s = useMyPromotions();
  if (s.isLoading) return <LoadingCards />;

  return (
    <div className="space-y-6">
      {s.toast && <PromotionToast toast={s.toast} onClose={s.dismissToast} />}
      <MyPromotionsHeader isFetching={s.isFetching} dataUpdatedAt={s.dataUpdatedAt} onRefresh={s.refetch} />
      <PromotionStatsCards stats={s.stats} />
      <PromotionFilterTabs filter={s.filter} stats={s.stats} onChange={s.setFilter} />

      {s.visible.length === 0 ? (
        <PromotionsEmpty filter={s.filter} onPromote={() => s.open({ kind: 'picker' })} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {s.visible.map((property) => (
            <PromotedPropertyCard
              key={property.id}
              property={property}
              promotion={s.promotions[property.id]}
              onViewProperty={s.viewProperty}
              onExtend={(p) => s.open({ kind: 'extend', property: p })}
              onAddUrgent={() => s.open({ kind: 'urgent', property })}
              onToggleAutoExtend={s.toggleAutoExtend}
              onCompleteAutoExtend={s.completeAutoExtend}
              onViewHistory={(p) => s.open({ kind: 'history', property: p })}
              isAddingUrgent={s.actionLoading === s.promotions[property.id]?._id}
            />
          ))}
        </div>
      )}

      <MyPromotionsDialogs dialog={s.dialog} promotions={s.promotions} open={s.open} close={s.close} closeAndRefresh={s.closeAndRefresh} />
    </div>
  );
};

export default MyPromotions;
