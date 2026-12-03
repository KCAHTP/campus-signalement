import { createStore, set, get, del, values } from 'idb-keyval'

const store = createStore('campus-db', 'pending-reports')

export const addPending = (item) => set(item.id, item, store)
export const removePending = (id) => del(id, store)
export const listPending = () => values(store)
export const isPending = async (id) => (await get(id, store)) !== undefined