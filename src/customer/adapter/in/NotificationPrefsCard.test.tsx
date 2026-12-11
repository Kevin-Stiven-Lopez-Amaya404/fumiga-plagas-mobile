import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import type { PortalApi } from '../../application/ports'
import { NotificationPrefsCard } from './CustomerScreens'

// Los íconos cargan fuentes (expo-asset), que no existen en jest.
jest.mock('@expo/vector-icons', () => ({ MaterialCommunityIcons: () => null }))

function api(save: PortalApi['saveNotificationPrefs']) {
  return { notificationPrefs: async () => ({ enRouteEmail: true, certificateExpiringEmail: true, monthlySummaryEmail: true }), saveNotificationPrefs: save } as unknown as PortalApi
}

describe('Avisos por correo (HU-CLI-007)', () => {
  it('apagar un aviso lo guarda', async () => {
    const save = jest.fn(async (p) => p)
    await render(<NotificationPrefsCard api={api(save)} />)
    await screen.findByText('Cuando el técnico va en camino')
    await fireEvent.press(screen.getAllByRole('radio', { name: 'No' })[0])
    expect(save).toHaveBeenCalledWith({ enRouteEmail: false, certificateExpiringEmail: true, monthlySummaryEmail: true })
    await waitFor(() => expect(screen.getAllByRole('radio', { name: 'No' })[0].props.accessibilityState.selected).toBe(true))
  })

  it('si no se puede guardar, vuelve como estaba y lo dice', async () => {
    await render(<NotificationPrefsCard api={api(async () => { throw new Error('Sin conexión') })} />)
    await screen.findByText('Cuando el técnico va en camino')
    await fireEvent.press(screen.getAllByRole('radio', { name: 'No' })[0])
    expect(await screen.findByText('Sin conexión')).toBeTruthy()
    await waitFor(() => expect(screen.getAllByRole('radio', { name: 'Sí' })[0].props.accessibilityState.selected).toBe(true))
  })
})
