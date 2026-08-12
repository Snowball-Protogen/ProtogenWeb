"use strict";

/* =========================================================
   PROTOGEN CONTROL
   ========================================================= */

let faces = [];
let currentFace = null;
let selectedFile = null;
let currentMode = "camera";
let connected = false;


/* =========================================================
   SAFE ELEMENT HELPERS
   ========================================================= */

function $(id) {
    return document.getElementById(id);
}

function on(id, event, callback) {

    const element = $(id);

    if (!element) {
        console.warn("Missing HTML element:", id);
        return;
    }

    element.addEventListener(event, callback);
}


/* =========================================================
   NAVIGATION
   ========================================================= */

const titles = {

    home: [
        "Protogen Control",
        "Connect your Protogen to begin"
    ],

    faces: [
        "Face Library",
        "Browse your saved faces"
    ],

    control: [
        "Control Panel",
        "Control your connected Protogen"
    ],

    manual: [
        "Manual Select",
        "Choose a face manually"
    ],

    camera: [
        "Camera Expressions",
        "Expression detection"
    ],

    upload: [
        "Upload Project",
        "Upload faces.json to the cloud"
    ]

};


function showPage(page) {

    document
        .querySelectorAll(".page")
        .forEach(element => {

            element.classList.remove("active");

        });


    const target = $(`page-${page}`);

    if (!target) {

        console.warn(
            "Page does not exist:",
            page
        );

        return;

    }


    target.classList.add("active");


    document
        .querySelectorAll(".nav")
        .forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.page === page
            );

        });


    if (titles[page]) {

        $("pageTitle").textContent =
            titles[page][0];

        $("pageSubtitle").textContent =
            titles[page][1];

    }

}


/* =========================================================
   ALL PAGE BUTTONS
   ========================================================= */

document.addEventListener("click", event => {

    const button =
        event.target.closest("[data-page]");

    if (!button) return;


    const page =
        button.dataset.page;


    if (
        button.classList.contains("connected-only") &&
        !connected
    ) {

        return;

    }


    showPage(page);

});


/* =========================================================
   CONNECTION STATE
   ========================================================= */

function setConnectionState(
    state,
    name = "Protogen"
) {

    connected =
        state === "connected";


    const statusDot =
        $("statusDot");

    const topDot =
        $("topDot");

    const statusText =
        $("statusText");

    const topStatus =
        $("topStatus");

    const deviceName =
        $("deviceName");

    const notConnected =
        $("notConnected");

    const connectedHome =
        $("connectedHome");

    const welcomeName =
        $("welcomeName");


    if (
        !statusDot ||
        !topDot ||
        !statusText ||
        !topStatus
    ) {

        console.warn(
            "Connection UI elements missing."
        );

        return;

    }


    statusDot.className =
        "dot";

    topDot.className =
        "dot";


    if (state === "connected") {

        statusDot.classList.add("green");
        topDot.classList.add("green");

        statusText.textContent =
            "Connected";

        topStatus.textContent =
            "Connected";

        if (deviceName)
            deviceName.textContent =
                name;

        if (welcomeName)
            welcomeName.textContent =
                name;

        if (notConnected)
            notConnected.classList.add("hidden");

        if (connectedHome)
            connectedHome.classList.remove("hidden");

    }


    else if (state === "viewing") {

        statusDot.classList.add("orange");
        topDot.classList.add("orange");

        statusText.textContent =
            "Viewing mode";

        topStatus.textContent =
            "Viewing mode";

        if (deviceName)
            deviceName.textContent =
                "No Protogen";

        if (notConnected)
            notConnected.classList.remove("hidden");

        if (connectedHome)
            connectedHome.classList.add("hidden");

    }


    else {

        statusDot.classList.add("red");
        topDot.classList.add("red");

        statusText.textContent =
            "Not connected";

        topStatus.textContent =
            "Not connected";

        if (deviceName)
            deviceName.textContent =
                "No Protogen";

        if (notConnected)
            notConnected.classList.remove("hidden");

        if (connectedHome)
            connectedHome.classList.add("hidden");

    }

}


/* =========================================================
   FACE DATA
   ========================================================= */

function getFaceName(face, fallback = "Unknown") {

    if (!face) return fallback;

    return (
        face.name ||
        face.Name ||
        face.id ||
        fallback
    );

}


function getPixels(face) {

    if (!face) return null;

    if (Array.isArray(face.pixels))
        return face.pixels;

    if (Array.isArray(face.leds))
        return face.leds;

    if (Array.isArray(face.matrix))
        return face.matrix;

    if (Array.isArray(face.data))
        return face.data;

    return null;

}


/* =========================================================
   PROCESS faces.json
   ========================================================= */

function processFaceData(data) {

    if (!data) {

        faces = [];

        renderFaces();

        return;

    }


    if (Array.isArray(data)) {

        faces = data;

    }

    else if (Array.isArray(data.faces)) {

        faces = data.faces;

    }

    else if (
        data.faces &&
        typeof data.faces === "object"
    ) {

        faces =
            Object.entries(data.faces)
                .map(([name, value]) => {

                    return {
                        name,
                        ...(value || {})
                    };

                });

    }

    else {

        faces =
            Object.entries(data)
                .filter(([, value]) => {

                    return (
                        value &&
                        typeof value === "object" &&
                        !Array.isArray(value)
                    );

                })
                .map(([name, value]) => {

                    return {
                        name,
                        ...value
                    };

                });

    }


    faces =
        faces.map((face, index) => {

            return {
                ...face,

                name:
                    getFaceName(
                        face,
                        `Face ${index + 1}`
                    )

            };

        });


    console.log(
        "Faces loaded:",
        faces.length
    );


    renderFaces();

    renderManualFaces();


    if (faces.length > 0) {

        const idle =
            faces.find(
                face =>
                    face.name.toLowerCase() === "idle"
            );


        setCurrentFace(
            idle || faces[0]
        );

    }

}


/* =========================================================
   LOAD LOCAL faces.json
   ========================================================= */

async function loadLocalFaces() {

    try {

        const response =
            await fetch(
                "faces.json",
                {
                    cache: "no-store"
                }
            );


        if (!response.ok) {

            throw new Error(
                `faces.json HTTP ${response.status}`
            );

        }


        const data =
            await response.json();


        processFaceData(data);


        console.log(
            "Loaded local faces.json"
        );


        return true;

    }

    catch (error) {

        console.warn(
            "Local faces.json unavailable:",
            error
        );


        return false;

    }

}


/* =========================================================
   SUPABASE CLOUD
   ========================================================= */

async function supabaseRequest(
    path,
    options = {}
) {

    if (
        typeof SUPABASE_URL === "undefined" ||
        typeof SUPABASE_ANON_KEY === "undefined"
    ) {

        throw new Error(
            "Supabase config is missing."
        );

    }


    const response =
        await fetch(
            `${SUPABASE_URL}/rest/v1/${path}`,
            {

                ...options,

                headers: {

                    "apikey":
                        SUPABASE_ANON_KEY,

                    "Authorization":
                        `Bearer ${SUPABASE_ANON_KEY}`,

                    "Content-Type":
                        "application/json",

                    ...(options.headers || {})

                }

            }
        );


    const text =
        await response.text();


    if (!response.ok) {

        let error;

        try {

            error = JSON.parse(text);

        }

        catch {

            error = {
                message: text
            };

        }


        throw new Error(
            error.message ||
            `Supabase HTTP ${response.status}`
        );

    }


    if (!text)
        return null;


    return JSON.parse(text);

}


/* =========================================================
   LOAD CLOUD
   ========================================================= */

async function loadCloudFaces() {

    try {

        const rows =
            await supabaseRequest(
                "face_projects?select=*&order=created_at.desc&limit=1"
            );


        if (
            !rows ||
            !rows.length
        ) {

            return false;

        }


        const project =
            rows[0];


        processFaceData(
            project.data
        );


        console.log(
            "Loaded faces from cloud."
        );


        return true;

    }

    catch (error) {

        console.warn(
            "Cloud faces unavailable:",
            error
        );


        return false;

    }

}


/* =========================================================
   LOAD EVERYTHING
   ========================================================= */

async function loadFaces() {

    const local =
        await loadLocalFaces();


    if (local && faces.length) {

        renderFaces();

        return;

    }


    await loadCloudFaces();


    renderFaces();

}


/* =========================================================
   LED PREVIEW
   ========================================================= */

function createPreview(face) {

    const wrapper =
        document.createElement("div");


    const data =
        getPixels(face);


    if (!data) {

        wrapper.innerHTML = `
            <span style="
                color:#657180;
                font-size:11px;
            ">
                LED preview unavailable
            </span>
        `;

        return wrapper;

    }


    let rows = [];

    let width =
        Number(face.width) ||
        Number(face.cols) ||
        16;

    let height =
        Number(face.height) ||
        Number(face.rows) ||
        8;


    if (
        Array.isArray(data[0])
    ) {

        rows = data;

        height =
            rows.length;

        width =
            Math.max(
                ...rows.map(
                    row => row.length
                )
            );

    }

    else {

        height =
            Math.ceil(
                data.length / width
            );


        for (
            let y = 0;
            y < height;
            y++
        ) {

            rows.push(
                data.slice(
                    y * width,
                    (y + 1) * width
                )
            );

        }

    }


    const matrix =
        document.createElement("div");

    matrix.className =
        "led-matrix";


    matrix.style.gridTemplateColumns =
        `repeat(${width}, 1fr)`;


    for (
        let y = 0;
        y < height;
        y++
    ) {

        for (
            let x = 0;
            x < width;
            x++
        ) {

            const pixel =
                document.createElement("div");


            pixel.className =
                "pixel";


            const value =
                rows[y]?.[x];


            if (
                value === 1 ||
                value === true ||
                value === "1" ||
                value === "#" ||
                value === "on"
            ) {

                pixel.classList.add("on");

            }


            matrix.appendChild(
                pixel
            );

        }

    }


    wrapper.appendChild(
        matrix
    );


    return wrapper;

}


/* =========================================================
   RENDER FACES
   ========================================================= */

function renderFaces() {

    const grid =
        $("faceGrid");


    if (!grid) return;


    grid.innerHTML = "";


    if (!faces.length) {

        grid.innerHTML = `
            <div class="panel">
                No faces found.
            </div>
        `;

        return;

    }


    faces.forEach(face => {

        const card =
            document.createElement("div");

        card.className =
            "face-card";


        const preview =
            document.createElement("div");

        preview.className =
            "preview";


        preview.appendChild(
            createPreview(face)
        );


        card.appendChild(
            preview
        );


        const name =
            document.createElement("div");

        name.className =
            "face-name";

        name.textContent =
            getFaceName(face);


        card.appendChild(
            name
        );


        if (face.description) {

            const description =
                document.createElement("div");

            description.className =
                "face-description";

            description.textContent =
                face.description;

            card.appendChild(
                description
            );

        }


        card.addEventListener(
            "click",
            () => openFace(face)
        );


        grid.appendChild(
            card
        );

    });

}


/* =========================================================
   MANUAL
   ========================================================= */

function renderManualFaces() {

    const grid =
        $("manualGrid");


    if (!grid) return;


    grid.innerHTML = "";


    faces.forEach(face => {

        const card =
            document.createElement("div");

        card.className =
            "face-card";


        const preview =
            document.createElement("div");

        preview.className =
            "preview";


        preview.appendChild(
            createPreview(face)
        );


        card.appendChild(
            preview
        );


        const name =
            document.createElement("div");

        name.className =
            "face-name";

        name.textContent =
            getFaceName(face);


        card.appendChild(
            name
        );


        card.addEventListener(
            "click",
            () => {

                setCurrentFace(face);

                sendFaceToProtogen(face);

            }
        );


        grid.appendChild(
            card
        );

    });

}


/* =========================================================
   CURRENT FACE
   ========================================================= */

function setCurrentFace(face) {

    if (!face) return;


    currentFace =
        face;


    if ($("currentFaceName")) {

        $("currentFaceName").textContent =
            getFaceName(face);

    }


    if ($("cameraExpression")) {

        $("cameraExpression").textContent =
            getFaceName(face);

    }


    const current =
        $("currentFacePreview");


    if (current) {

        current.innerHTML = "";

        current.appendChild(
            createPreview(face)
        );

    }


    const camera =
        $("cameraPreview");


    if (camera) {

        camera.innerHTML = "";

        camera.appendChild(
            createPreview(face)
        );

    }

}


/* =========================================================
   MODAL
   ========================================================= */

function openFace(face) {

    currentFace =
        face;


    if ($("modalName")) {

        $("modalName").textContent =
            getFaceName(face);

    }


    const preview =
        $("modalPreview");


    if (preview) {

        preview.innerHTML = "";

        preview.appendChild(
            createPreview(face)
        );

    }


    if ($("modal")) {

        $("modal").classList.remove(
            "hidden"
        );

    }

}


on(
    "closeModal",
    "click",
    () => {

        $("modal")?.classList.add(
            "hidden"
        );

    }
);


document.addEventListener(
    "click",
    event => {

        if (
            event.target.classList.contains(
                "modal-bg"
            )
        ) {

            $("modal")?.classList.add(
                "hidden"
            );

        }

    }
);


on(
    "useFace",
    "click",
    () => {

        if (!currentFace)
            return;


        setCurrentFace(
            currentFace
        );


        sendFaceToProtogen(
            currentFace
        );


        $("modal")?.classList.add(
            "hidden"
        );

    }
);


/* =========================================================
   MODES
   ========================================================= */

on(
    "cameraMode",
    "click",
    () => {

        currentMode =
            "camera";


        $("cameraMode")
            ?.classList.add("active");

        $("manualMode")
            ?.classList.remove("active");


        if ($("modeText")) {

            $("modeText").textContent =
                "Camera mode active";

        }


        sendModeToProtogen(
            "camera"
        );

    }
);


on(
    "manualMode",
    "click",
    () => {

        currentMode =
            "manual";


        $("manualMode")
            ?.classList.add("active");

        $("cameraMode")
            ?.classList.remove("active");


        if ($("modeText")) {

            $("modeText").textContent =
                "Manual mode active";

        }


        sendModeToProtogen(
            "manual"
        );

    }
);


/* =========================================================
   ESP32 COMMUNICATION
   ========================================================= */

function sendFaceToProtogen(face) {

    console.log(
        "ESP32 FACE:",
        getFaceName(face)
    );

    /*
       Bluetooth/Web Bluetooth will be connected here
       when your ESP32 is ready.
    */

}


function sendModeToProtogen(mode) {

    console.log(
        "ESP32 MODE:",
        mode
    );

}


/* =========================================================
   FILE SELECTION
   ========================================================= */

on(
    "faceFile",
    "change",
    async event => {

        selectedFile =
            event.target.files?.[0] ||
            null;


        if (!selectedFile) {

            if ($("fileName"))
                $("fileName").textContent =
                    "Choose faces.json";

            if ($("faceCount"))
                $("faceCount").textContent =
                    "No file selected.";

            return;

        }


        if ($("fileName"))
            $("fileName").textContent =
                selectedFile.name;


        try {

            const text =
                await selectedFile.text();


            const data =
                JSON.parse(text);


            let tempFaces = [];


            if (Array.isArray(data))
                tempFaces = data;

            else if (Array.isArray(data.faces))
                tempFaces = data.faces;

            else if (data.faces)
                tempFaces =
                    Object.values(data.faces);

            else
                tempFaces =
                    Object.values(data)
                        .filter(
                            value =>
                                value &&
                                typeof value === "object"
                        );


            if ($("faceCount")) {

                $("faceCount").textContent =
                    `${selectedFile.name} — ${tempFaces.length} faces found.`;

            }

        }

        catch {

            if ($("faceCount")) {

                $("faceCount").textContent =
                    "Invalid JSON file.";

            }

        }

    }
);


/* =========================================================
   UPLOAD
   ========================================================= */

on(
    "uploadButton",
    "click",
    uploadProject
);


async function uploadProject() {

    const status =
        $("uploadStatus");


    if (status)
        status.textContent =
            "";


    if (!selectedFile) {

        if (status)
            status.textContent =
                "Choose faces.json first.";

        return;

    }


    const pin =
        $("uploadPin")?.value.trim();


    if (pin !== "1010") {

        if (status)
            status.textContent =
                "Incorrect upload code.";

        return;

    }


    try {

        if (status)
            status.textContent =
                "Reading faces.json...";


        const text =
            await selectedFile.text();


        const data =
            JSON.parse(text);


        if (status)
            status.textContent =
                "Uploading to cloud...";


        await supabaseRequest(
            "face_projects",
            {

                method: "POST",

                headers: {
                    "Prefer":
                        "return=minimal"
                },

                body:
                    JSON.stringify({

                        name:
                            selectedFile.name,

                        data:
                            data

                    })

            }
        );


        processFaceData(
            data
        );


        if (status)
            status.textContent =
                "✓ Uploaded successfully!";


    }

    catch (error) {

        console.error(
            "UPLOAD ERROR:",
            error
        );


        if (status)
            status.textContent =
                "Upload failed: " +
                error.message;

    }

}


/* =========================================================
   RELOAD
   ========================================================= */

on(
    "reloadFaces",
    "click",
    loadFaces
);


/* =========================================================
   START
   ========================================================= */

setConnectionState(
    "viewing"
);


showPage(
    "home"
);


loadFaces();