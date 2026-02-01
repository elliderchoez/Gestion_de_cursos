declare module 'react-native-netinfo' {
  export interface NetInfoState {
    isConnected: boolean | null
    isInternetReachable: boolean | null
    type: string
  }

  export interface NetInfoEventPayload extends NetInfoState {}

  export default {
    addEventListener: (
      listener: (state: NetInfoEventPayload) => void
    ) => () => void,
    fetch: () => Promise<NetInfoState>,
  }
}
