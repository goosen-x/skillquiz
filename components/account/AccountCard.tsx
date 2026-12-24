import { useState } from 'react'
import { LogOut } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/gooseui/button'
import { deleteAccount, signOut } from '@/lib/account/history'

/** Вошли: выход и удаление кабинета. Удаление в два шага, вернуть его нельзя */
export function AccountCard({ account }: { account: string }) {
	const [busy, setBusy] = useState(false)
	const [confirming, setConfirming] = useState(false)

	async function run(task: () => Promise<void>, done: string) {
		setBusy(true)
		try {
			await task()
			toast.success(done)
		} catch (error) {
			toast.error((error as Error).message)
			setBusy(false)
		}
	}

	const leave = async () => {
		if (!(await signOut())) throw new Error('Вы вышли, но последние результаты не попали в кабинет. Они остались в этом браузере')
	}

	return (
		<>
			<p className='mt-3 text-sm leading-relaxed'>
				{account ? (
					<>
						Почта <span className='font-semibold break-all'>{account}</span>.{' '}
					</>
				) : null}
				Новые результаты сохраняются здесь сами. Войдите с этой же почтой на другом устройстве, и они появятся там
			</p>
			{confirming ? (
				<div className='mt-5 rounded-2xl border border-destructive p-4'>
					<p className='text-sm font-semibold'>Удалить кабинет и все результаты в нём? Вернуть их не получится</p>
					<div className='mt-3 flex flex-wrap gap-2'>
						<Button
							variant='destructive'
							disabled={busy}
							onClick={() => run(deleteAccount, 'Кабинет и результаты удалены')}
							className='h-11 px-4 font-semibold'
						>
							Удалить
						</Button>
						<Button variant='outline' disabled={busy} onClick={() => setConfirming(false)} className='h-11 px-4 font-semibold'>
							Отмена
						</Button>
					</div>
				</div>
			) : (
				<div className='mt-5 flex flex-wrap items-center gap-x-4 gap-y-2'>
					<Button
						variant='outline'
						disabled={busy}
						onClick={() => run(leave, 'Вы вышли. История убрана из этого браузера')}
						className='h-11 px-4 font-semibold'
					>
						<LogOut aria-hidden='true' />
						Выйти
					</Button>
					<button
						type='button'
						disabled={busy}
						onClick={() => setConfirming(true)}
						className='py-2 text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground'
					>
						Удалить кабинет
					</button>
				</div>
			)}
		</>
	)
}
