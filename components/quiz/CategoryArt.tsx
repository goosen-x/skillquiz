'use client'

import Image from 'next/image'
import { useState } from 'react'

export function CategoryImage({
	figure,
	spiral
}: {
	figure: string
	spiral: boolean
}) {
	const [loaded, setLoaded] = useState(false)
	return (
		<Image
			src={spiral ? '/images/spiral-540.webp' : `${figure}.webp`}
			width={spiral ? 540 : 384}
			height={spiral ? 640 : 384}
			alt=''
			unoptimized
			loading='eager'
			className='h-auto w-full bg-contain bg-top bg-no-repeat lg:h-full lg:object-contain lg:object-top'
			style={
				loaded ? undefined : { backgroundImage: `url(${figure}-still.webp)` }
			}
			onLoad={() => setLoaded(true)}
		/>
	)
}
