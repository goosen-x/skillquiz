'use client'

import { ADS_MODE, YANDEX_AD_BLOCK_ID } from '@/lib/site'
import { cn } from '@/lib/utils'
import { useYandexAd } from './useYandexAd'

/** Статьи переходят на три колонки при xl, тесты показывают рекламу сбоку при lg. */
type Place = 'content' | 'content-mobile' | 'sidebar' | 'article-inline' | 'article-sidebar'

const PLACES: Record<Place, { className: string; media?: string }> = {
	'article-inline': { className: 'my-6 min-h-[18.75rem] xl:hidden', media: '(width < 80rem)' },
	'article-sidebar': { className: 'min-h-[calc(100dvh-var(--chrome-h,4rem)-3rem)]', media: '(min-width: 80rem)' },
	content: { className: 'my-6 min-h-[300px]' },
	'content-mobile': { className: 'my-6 min-h-[300px] lg:hidden', media: '(max-width: 1023px)' },
	sidebar: { className: 'min-h-[600px]', media: '(min-width: 1024px)' }
}

/**
 * Рекламное место РСЯ. Высота зарезервирована, чтобы объявление не сдвигало страницу.
 * Скрытое на этой ширине место объявление не запрашивает.
 */
export function AdSection({ place = 'content' }: { place?: Place }) {
	const { className, media } = PLACES[place]
	if (ADS_MODE === 'off') return null
	if (ADS_MODE === 'preview' || !YANDEX_AD_BLOCK_ID) {
		return (
			<div
				data-no-print
				data-ad-place={place}
				className={cn(
					'grid w-full place-items-center rounded-2xl border border-dashed border-muted-foreground/50 text-sm text-muted-foreground',
					className
				)}
			>
				Место под рекламу
			</div>
		)
	}
	return <AdSlot blockId={YANDEX_AD_BLOCK_ID} place={place} className={className} media={media} />
}

function AdSlot({ blockId, place, className, media }: { blockId: string; place: Place; className: string; media?: string }) {
	const id = `yandex_rtb_${blockId}_${place}`
	useYandexAd(blockId, id, media)
	return (
		<div className={cn('w-full', className)} data-no-print data-ad-place={place}>
			<div id={id} className='mx-auto w-full' />
		</div>
	)
}
