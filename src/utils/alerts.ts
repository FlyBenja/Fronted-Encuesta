import Swal from 'sweetalert2';
import 'sweetalert2/dist/sweetalert2.min.css';
export const successAlert = (title: string, text?: string) => Swal.fire({ icon: 'success', titleText: title, text, confirmButtonColor: '#047857' });
export const errorAlert = (message: string) => Swal.fire({ icon: 'error', titleText: 'Ocurrió un problema', text: message, confirmButtonColor: '#047857' });
export const confirmAlert = async (title: string, text: string) => (await Swal.fire({ icon: 'question', titleText: title, text, showCancelButton: true, confirmButtonText: 'Confirmar', cancelButtonText: 'Cancelar', confirmButtonColor: '#047857' })).isConfirmed;

export const editNameAlert = async (name: string): Promise<string | null> => {
  const result = await Swal.fire({ titleText: 'Editar opción', text: 'Corregí el nombre sin sustituir a la persona original.', input: 'text', inputValue: name, inputAttributes: { maxlength: '90' }, showCancelButton: true, confirmButtonText: 'Guardar', cancelButtonText: 'Cancelar', confirmButtonColor: '#047857', inputValidator: value => !value.trim() || value.trim().length > 90 ? 'Ingresá un nombre válido (1–90 caracteres)' : undefined });
  return result.isConfirmed && typeof result.value === 'string' ? result.value.trim() : null;
};

export const warningAlert = (message: string) => Swal.fire({icon:'warning', titleText:'Registro parcial', text:message, confirmButtonColor:'#047857'});
