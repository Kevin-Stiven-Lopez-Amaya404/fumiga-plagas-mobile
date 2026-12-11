import { act, render, screen } from '@testing-library/react-native'
import { Text } from 'react-native'
import { Screen } from './ui'

// Los íconos cargan fuentes (expo-asset), que no existen en jest.
jest.mock('@expo/vector-icons', () => ({ MaterialCommunityIcons: () => null }))

const control = () => screen.getByTestId('screen-body').props.refreshControl

describe('Screen: deslizar para actualizar', () => {
  it('sin onRefresh no hay control', async () => {
    await render(<Screen title="X"><Text>hola</Text></Screen>)
    expect(control()).toBeUndefined()
  })

  it('llama a onRefresh y apaga el indicador al terminar', async () => {
    let done!: () => void
    const onRefresh = jest.fn(() => new Promise<void>((r) => { done = r }))
    await render(<Screen title="X" onRefresh={onRefresh}><Text>hola</Text></Screen>)
    await act(async () => { control().props.onRefresh() })
    expect(onRefresh).toHaveBeenCalledTimes(1)
    expect(control().props.refreshing).toBe(true)
    await act(async () => { done() })
    expect(control().props.refreshing).toBe(false)
  })
})
