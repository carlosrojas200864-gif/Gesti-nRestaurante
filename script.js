// --- CARGA DE DATOS DESDE LOCALSTORAGE ---
let inventario = JSON.parse(localStorage.getItem('inventario')) || {};
let platillos = JSON.parse(localStorage.getItem('platillos')) || [];
let ventas = JSON.parse(localStorage.getItem('ventas')) || [];

// --- SISTEMA DE NAVEGACIÓN ---
function showSection(id) {
    document.querySelectorAll('section').forEach(s => s.style.display = 'none');
    document.getElementById(id).style.display = 'block';
    actualizarVistas();
}

// --- GESTIÓN DE INVENTARIO ---
document.getElementById('form-insumo')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const nombre = document.getElementById('insumo-nombre').value.toLowerCase().trim();
    const cantidad = parseFloat(document.getElementById('insumo-cantidad').value);
    const unidad = document.getElementById('insumo-unidad').value;

    if (inventario[nombre]) {
        inventario[nombre].cantidad += cantidad;
    } else {
        inventario[nombre] = { cantidad, unidad };
    }
    save();
    e.target.reset();
});

function eliminarInsumo(nombre) {
    if (confirm(`¿Eliminar ${nombre} del inventario?`)) {
        delete inventario[nombre];
        save();
    }
}

// --- GESTIÓN DE PLATILLOS ---
function agregarInputIngrediente() {
    const container = document.getElementById('lista-ingredientes-platillo');
    const insumosDisponibles = Object.keys(inventario);

    if (insumosDisponibles.length === 0) {
        alert("⚠️ Registra insumos en el inventario primero.");
        return;
    }

    const div = document.createElement('div');
    div.className = 'row';
    div.style.marginBottom = "8px";
    div.innerHTML = `
        <select class="ing-nombre" style="flex:2">${insumosDisponibles.map(i => `<option value="${i}">${i}</option>`).join('')}</select>
        <input type="number" placeholder="Cant." class="ing-cant" style="flex:1" required>
        <button type="button" class="btn-delete" onclick="this.parentElement.remove()">✕</button>
    `;
    container.appendChild(div);
}

document.getElementById('form-platillo')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const nombre = document.getElementById('platillo-nombre').value;
    const precio = parseFloat(document.getElementById('platillo-precio').value);
    const nombresIng = document.querySelectorAll('.ing-nombre');
    const cantsIng = document.querySelectorAll('.ing-cant');

    let receta = [];
    nombresIng.forEach((sel, i) => {
        receta.push({ nombre: sel.value, cantidad: parseFloat(cantsIng[i].value) });
    });

    platillos.push({ nombre, precio, receta });
    save();
    e.target.reset();
    document.getElementById('lista-ingredientes-platillo').innerHTML = '';
});

function eliminarPlatillo(index) {
    if (confirm("¿Eliminar este platillo?")) {
        platillos.splice(index, 1);
        save();
    }
}

// --- GESTIÓN DE VENTAS ---
function registrarVenta() {
    const idx = document.getElementById('select-platillo').value;
    if (idx === "") return alert("Selecciona un plato.");

    const plato = platillos[idx];

    // Validar stock antes de vender
    for (let ing of plato.receta) {
        if (!inventario[ing.nombre] || inventario[ing.nombre].cantidad < ing.cantidad) {
            return alert(`❌ No hay suficiente stock de: ${ing.nombre}`);
        }
    }

    // Descontar del inventario
    plato.receta.forEach(ing => {
        inventario[ing.nombre].cantidad -= ing.cantidad;
    });

    ventas.push({ 
        plato: plato.nombre, 
        precio: plato.precio, 
        fecha: new Date().toLocaleTimeString() 
    });
    save();
}

function eliminarVenta(index) {
    if (confirm("¿Anular esta venta?")) {
        ventas.splice(index, 1);
        save();
    }
}

function limpiarTodoElHistorial() {
    if (confirm("¿Borrar todas las ventas registradas?")) {
        ventas = [];
        save();
    }
}

// --- ACTUALIZACIÓN DE LA INTERFAZ (ALERTA A LOS 5KG / 50 UNID / 2L) ---
function actualizarVistas() {
    const tInv = document.getElementById('tabla-inventario');
    if (tInv) {
        tInv.innerHTML = '';
        for (let n in inventario) {
            const stock = inventario[n].cantidad;
            const unidad = inventario[n].unidad;
            
            // --- NUEVOS UMBRALES CORREGIDOS ---
            let umbralMinimo = 50;           // 50 unidades
            if (unidad === "gramos") umbralMinimo = 5000;  // 5,000 gramos (5kg)
            if (unidad === "ml") umbralMinimo = 2000;      // 2,000 ml (2 Litros)
            // ----------------------------------

            let estadoHTML = `<span style="color: #10b981; font-weight: bold;">● Ok</span>`;
            let filaEstilo = "";

            if (stock <= 0) {
                estadoHTML = `<span style="color: #ef4444; font-weight: bold;">● Agotado</span>`;
                filaEstilo = "background-color: #fef2f2;";
            } else if (stock <= umbralMinimo) {
                estadoHTML = `<span style="color: #f59e0b; font-weight: bold;">● Stock Bajo</span>`;
                filaEstilo = "background-color: #fffbeb;";
            }

            tInv.innerHTML += `<tr style="${filaEstilo}">
                <td style="font-weight:500; text-transform:capitalize;">${n}</td>
                <td>${stock.toFixed(2)}</td>
                <td><span style="color:var(--text-muted)">${unidad}</span></td>
                <td>${estadoHTML}</td>
                <td><button class="btn-delete" onclick="eliminarInsumo('${n}')">Eliminar</button></td>
            </tr>`;
        }
    }

    const tPla = document.getElementById('tabla-platillos');
    if (tPla) {
        tPla.innerHTML = '';
        platillos.forEach((p, i) => {
            const listaIng = p.receta.map(r => r.nombre).join(', ');
            tPla.innerHTML += `<tr>
                <td style="font-weight:500">${p.nombre}</td>
                <td style="color:var(--accent); font-weight:600">$${p.precio}</td>
                <td><small style="color:var(--text-muted)">${listaIng}</small></td>
                <td><button class="btn-delete" onclick="eliminarPlatillo(${i})">Eliminar</button></td>
            </tr>`;
        });
    }

    const sel = document.getElementById('select-platillo');
    if (sel) {
        sel.innerHTML = '<option value="">-- Seleccionar Plato --</option>' + 
            platillos.map((p, i) => `<option value="${i}">${p.nombre} ($${p.precio})</option>`).join('');
    }

    const hist = document.getElementById('historial-ventas');
    if (hist) {
        hist.innerHTML = '';
        let total = 0;
        ventas.forEach((v, i) => {
            hist.innerHTML += `
                <li style="display: flex; justify-content: space-between; align-items: center; background: white; padding: 12px; border-radius: 8px; margin-bottom: 8px; border: 1px solid #e2e8f0;">
                    <span><strong>${v.plato}</strong> <small style="color:gray">(${v.fecha})</small></span>
                    <div>
                        <span style="font-weight:700; color:var(--accent); margin-right:15px">$${v.precio}</span>
                        <button class="btn-delete" onclick="eliminarVenta(${i})" style="padding:4px 8px; font-size:11px;">✕</button>
                    </div>
                </li>`;
            total += v.precio;
        });
        document.getElementById('total-dia').innerText = `$${total.toFixed(2)}`;
    }
}

function save() {
    localStorage.setItem('inventario', JSON.stringify(inventario));
    localStorage.setItem('platillos', JSON.stringify(platillos));
    localStorage.setItem('ventas', JSON.stringify(ventas));
    actualizarVistas();
}

window.onload = () => showSection('inventario');