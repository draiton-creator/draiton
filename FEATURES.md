# Funcionalidad de edici¢n de datos personales y descarga de PDF para empleados 
  
## Descripci¢n  
  
Este conjunto de cambios implementa las siguientes funcionalidades en la aplicaci¢n:  
  
### 1. Edici¢n de datos personales por parte del empleado  
  
- Se ha a¤adido la capacidad para que los empleados editen sus propios datos personales desde su dashboard  
- Se implementaron componentes de edici¢n inline para campos como tel‚fono, nivel formativo, nacionalidad, pa¡s de residencia, municipio, c¢digo postal, direcci¢n de trabajo, sexo y n£mero de hijos  
- Se cre¢ un componente especial para la edici¢n del campo de g‚nero con selector desplegable  
- Se implement¢ un componente especial para la edici¢n de fechas (fecha de nacimiento) 
  
### 2. Mejora del dise¤o del dashboard del empleado  
  
- Se reorganizaron visualmente los datos personales y contractuales en secciones claras  
- Se a¤adi¢ un mensaje de advertencia importante sobre la responsabilidad del empleado en mantener sus datos actualizados  
- Se mejor¢ la presentaci¢n visual con cajas individuales para cada campo de informaci¢n  
  
### 3. Descarga de PDF con datos del empleado  
  
- Se implement¢ la funcionalidad para que los empleados puedan descargar sus datos en un documento PDF oficial  
- El PDF incluye tanto datos personales como contractuales  
- El documento est  completamente en espa¤ol y tiene un dise¤o profesional con colores atractivos  
- Se manejan adecuadamente los errores de permisos y fechas inv lidas 
  
## Archivos modificados  
  
- \`src/app/dashboard/employee/employee-dashboard.tsx\`: Componente principal con la funcionalidad de edici¢n y descarga  
- \`src/app/dashboard/employee/generate-employee-data-pdf.ts\`: Funci¢n para generar el PDF con los datos del empleado  
- \`firestore.rules\`: Reglas de seguridad actualizadas para permitir que los empleados editen sus propios datos  
  
## Caracter¡sticas t‚cnicas  
  
- Los empleados pueden editar solo ciertos campos de su perfil  
- Las reglas de seguridad permiten que un empleado actualice sus propios datos personales  
- El sistema maneja adecuadamente los errores de permisos  
- El PDF generado es profesional y contiene toda la informaci¢n relevante  
- Se incluyen validaciones para manejar fechas inv lidas 
