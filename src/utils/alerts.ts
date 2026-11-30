import Swal from 'sweetalert2';
import 'sweetalert2/dist/sweetalert2.min.css';
export const successAlert = (title: string, text?: string) => Swal.fire({ icon: 'success', titleText: title, text, confirmButtonColor: '#047857' });
export const errorAlert = (message: string) => Swal.fire({ icon: 'error', titleText: 'Ocurrió un problema', text: message, confirmButtonColor: '#047857' });
export const confirmAlert = async (title: string, text: string) => (await Swal.fire({ icon: 'question', titleText: title, text, showCancelButton: true, confirmButtonText: 'Confirmar', cancelButtonText: 'Cancelar', confirmButtonColor: '#047857' })).isConfirmed;
