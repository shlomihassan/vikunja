import type {InjectionKey, Ref} from 'vue'
import type {IProject} from '@/modelTypes/IProject'

// Task detail provides the viewed task's project so pills can hide the
// project prefix for siblings; baseStore.currentProject lags there
// (it is only updated on route leave) and points at the backdrop
// project when the task opens as a modal.
export const taskLinkCurrentProjectIdKey: InjectionKey<Ref<IProject['id'] | undefined>> = Symbol('taskLinkCurrentProjectId')
