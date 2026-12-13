# Anglian Water

Contador inteligente de Anglian Water: consumo de agua por hora y por día, leído de la nube de Anglian Water (solo Reino Unido).

## Instalación

1. En Gladys, abra **Integraciones** y después la tienda de integraciones externas.
2. Busque **Anglian Water** y pulse **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Necesita una cuenta de Anglian Water cuya cuenta de facturación tenga un contador inteligente (smart o enhanced smart); los contadores básicos leídos a mano no son compatibles.

- **Número de cuenta**: figura en su última factura.
- **Token de actualización**: el token OAuth de actualización de su sesión de Anglian Water My Account. La integración no reproduce el inicio de sesión interactivo (correo, contraseña, código por correo): usted aporta el token y ella conserva el más reciente que recibe en su volumen privado `/data`.
- **Intervalo de actualización**: con qué frecuencia se lee la nube (una hora por defecto). Los datos del contador llevan un día de retraso, hasta cuatro.

El botón **Probar la conexión** comprueba las credenciales; después lance una búsqueda de dispositivos.

## Uso

Cada contador inteligente se convierte en un dispositivo con cuatro sensores: lectura del contador (m³), consumo de ayer (L), último consumo horario (L) y coste del agua de ayer (£, si su tarifa lo proporciona).

## Escenas y paneles

- Disparador **Nueva lectura del contador**: llegó una lectura más reciente (variables: lectura, consumo).
- Disparador **Datos del contador retrasados**: sin lecturas desde hace más de cuatro días (variable: días de retraso).
- Acción de escena **Actualizar datos de agua**: lee la nube ahora, como máximo una vez por minuto (salidas: contadores, consumo de ayer).
- Widget **Consumo de agua**: consumo de ayer, lectura, gráfico semanal, actualidad de los datos y botón de actualizar.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-anglian-water/issues).
