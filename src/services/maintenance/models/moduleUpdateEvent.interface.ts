// Payload que emite el backend en `update-module` (module.controller.ts)
export interface ModuleUpdateEvent {
  moduleName: string;
  isActive: boolean;
  isBlocked: boolean;
}
