# Ruta 157

Gym, running, dieta y progreso en una sola app web. Funciona sin internet y sincroniza entre iPhone y computador.
Todo lo de abajo usa planes gratuitos. Hazlo desde el computador, en este orden (unos 30 a 40 minutos).

## 1. Publicar en GitHub Pages
1. En github.com crea un repositorio **público** llamado `ruta157`.
2. **Add file > Upload files**, arrastra **el contenido** de la carpeta descomprimida (incluidas `vendor`, `fonts`, `icons`) y pulsa **Commit changes**.
3. **Settings > Pages > Deploy from a branch > main / (root) > Save**.
4. En 1 o 2 minutos tendrás `https://TU_USUARIO.github.io/ruta157/`. Anota esa dirección.

Ya puedes usarla; por ahora guarda solo en cada dispositivo.

## 2. Base de datos (Supabase)
1. Crea cuenta en supabase.com y un proyecto nuevo en el plan **Free**.
2. Abre `supabase.sql`, cambia `TU_CORREO@gmail.com` (aparece **2 veces**) por tu correo en minúsculas.
3. Pega todo en **SQL Editor** y pulsa **Run**.
4. En los ajustes del proyecto (botón **Connect** o **Settings > API Keys**) copia la **Project URL** y la clave **publishable** (o **anon**).
5. En GitHub edita `config.js`, pega ambos datos entre las comillas y guarda.

No uses nunca la clave `secret` ni `service_role`.

## 3. Entrar con Google
1. En Supabase: **Authentication > Sign In / Providers > Google**. Copia la **Callback URL** que muestra.
2. En console.cloud.google.com crea un proyecto y configura la **pantalla de consentimiento** como *External*. Agrega tu correo como usuario de prueba.
3. **Credentials > Create credentials > OAuth client ID > Web application**. En *Authorized redirect URIs* pega la Callback URL.
4. Copia el **Client ID** y el **Client Secret** en la pantalla de Google de Supabase y actívalo. El secreto va solo ahí, nunca en GitHub.
5. En Supabase: **Authentication > URL Configuration**. En *Site URL* y en *Redirect URLs* pon tu dirección de GitHub Pages, con la `/` final.

Los nombres de los menús pueden variar un poco si Supabase o Google cambian sus pantallas.

## 4. iPhone 11
1. Abre tu dirección en Safari > **Compartir > Agregar a inicio**.
2. Abre la app desde el icono, ve a ⚙︎ y pulsa **Entrar con Google**. Safari y el icono guardan datos por separado, así que usa siempre el icono.
3. En la app **Atajos** crea un atajo llamado exactamente `Descanso`, con la acción **Iniciar temporizador** de **3 minutos**.
4. Prueba el botón en ⚙︎. La primera vez iOS puede pedir permiso. Vuelve a la app tocando arriba a la izquierda o cambiando de aplicación.

En el computador abre la misma dirección y entra con la misma cuenta.

## Cosas que conviene saber
- **Pausa de Supabase:** un proyecto gratuito se pausa tras 1 semana sin actividad. Se reactiva desde supabase.com; mientras tanto la app guarda en el dispositivo.
- **Copia de seguridad:** el plan gratuito no la incluye. Descarga una desde ⚙︎ cada mes.
- **Gym:** las series se guardan con la fecha de hoy. Aún no se pueden registrar entrenos de días pasados.
- **Editar:** desde la app cambias menú y metas. La rutina y el plan de running están en `data.js`.
- **Racha:** semanas seguidas con 3 sesiones o más (gym con al menos la mitad de las series, o una salida).
- **Si actualizas archivos:** cierra y abre la app con internet.

## Qué se probó y qué no
Probado en un navegador de computador con tamaños de teléfono y escritorio: registro, gráficos, uso sin internet y sincronización entre dos dispositivos (con un servidor simulado). El script de la base de datos y sus permisos se probaron en PostgreSQL 16.
**Falta probar con tus cuentas y tu iPhone:** Supabase real, entrada con Google y el Atajo.
