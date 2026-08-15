"use strict";

/* =========================================================
   PROTOGEN CONTROL
   ========================================================= */

let faces = [];
let currentFace = null;

let selectedFile = null;
let connected = false;
let currentMode = "camera";


/* =========================================================
   HELPERS
   ========================================================= */

function $(id) {
    return document.getElementById(id);
}


function safeOn(id, event, callback) {

    const element = $(id);

    if (!element) {
        console.warn("Missing element:", id);
        return;
    }

    element.addEventListener(
        event,
        callback
    );
}


/* =========================================================
   PREVIEW SIZING
   ========================================================= */

function installPreviewSizing() {

    if (
        document.getElementById(
            "protogen-preview-sizing"
        )
    ) {
        return;
    }

    const style =
        document.createElement("style");

    style.id =
        "protogen-preview-sizing";

    style.textContent = `
        .face-card-preview,
        .face-preview,
        .led-preview,
        .preview,
        .asset-preview,
        #currentFacePreview,
        #cameraPreview,
        #modalPreview {
            width:100%;
            max-width:100%;
            box-sizing:border-box;
            display:flex;
            align-items:center;
            justify-content:center;
            overflow:hidden;
        }

        .face-card-preview img,
        .face-preview img,
        .led-preview img,
        .preview img,
        .asset-preview img {
            display:block;
            width:100%;
            height:auto;
            max-width:100%;
            max-height:100%;
            aspect-ratio:64 / 32;
            object-fit:contain;
            image-rendering:pixelated;
            image-rendering:crisp-edges;
        }

        .protogen-led-preview {
            width:100%;
            max-width:640px;
            aspect-ratio:64 / 32;
            display:flex;
            align-items:center;
            justify-content:center;
            overflow:hidden;
            box-sizing:border-box;
        }

        .protogen-led-preview .led-matrix {
            width:100% !important;
            height:100% !important;
            max-width:100%;
            max-height:100%;
            display:grid;
            box-sizing:border-box;
        }

        .protogen-led-preview .led-pixel {
            width:100% !important;
            height:100% !important;
            min-width:0;
            min-height:0;
            aspect-ratio:1 / 1;
            box-sizing:border-box;
        }
    `;

    document.head.appendChild(style);
}


function autoSizeProtogenImages(
    root = document
) {

    root
        .querySelectorAll?.("img")
        .forEach(img => {

            img.style.width = "100%";
            img.style.height = "auto";
            img.style.maxWidth = "100%";
            img.style.maxHeight = "100%";
            img.style.aspectRatio = "64 / 32";
            img.style.objectFit = "contain";
            img.style.imageRendering = "pixelated";

        });
}


/* =========================================================
   PAGES
   ========================================================= */

const pageInfo = {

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

            element.classList.remove(
                "active"
            );

        });


    const target =
        $(`page-${page}`);


    if (!target) {

        console.warn(
            "Page missing:",
            page
        );

        return;
    }


    target.classList.add(
        "active"
    );


    document
        .querySelectorAll(".nav-button")
        .forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.page === page
            );

        });


    if (pageInfo[page]) {

        const title =
            $("pageTitle");

        const subtitle =
            $("pageSubtitle");

        if (title) {

            title.textContent =
                pageInfo[page][0];

        }

        if (subtitle) {

            subtitle.textContent =
                pageInfo[page][1];

        }

    }

}


/* =========================================================
   NAVIGATION
   ========================================================= */

document.addEventListener(
    "click",
    event => {

        const button =
            event.target.closest(
                "[data-page]"
            );

        if (!button) {
            return;
        }


        if (
            button.classList.contains(
                "connected-only"
            )
            &&
            !connected
        ) {

            showPage("home");

            return;
        }


        showPage(
            button.dataset.page
        );

    }
);


/* =========================================================
   CONNECTION UI
   ========================================================= */

function setConnectionState(
    state,
    name = "Protogen"
) {

    connected =
        state === "connected";


    const connectionIcon =
        $("connectionIcon");

    const connectionText =
        $("connectionText");

    const topDot =
        $("topStatusDot");

    const topText =
        $("topStatusText");

    const deviceName =
        $("deviceName");

    const welcomeName =
        $("welcomeDeviceName");

    const disconnected =
        $("homeDisconnected");

    const connectedHome =
        $("homeConnected");


    if (state === "connected") {

        if (connectionIcon) {

            connectionIcon.src =
                "connected.png";

        }

        if (connectionText) {

            connectionText.textContent =
                "Connected";

        }

        if (topDot) {

            topDot.className =
                "status-dot green";

        }

        if (topText) {

            topText.textContent =
                "Connected";

        }

        if (deviceName) {

            deviceName.textContent =
                name;

        }

        if (welcomeName) {

            welcomeName.textContent =
                name;

        }

        disconnected?.classList.add(
            "hidden"
        );

        connectedHome?.classList.remove(
            "hidden"
        );

    }

    else if (state === "viewing") {

        if (connectionIcon) {

            connectionIcon.src =
                "disconnected.png";

        }

        if (connectionText) {

            connectionText.textContent =
                "Viewing mode";

        }

        if (topDot) {

            topDot.className =
                "status-dot orange";

        }

        if (topText) {

            topText.textContent =
                "Viewing mode";

        }

        if (deviceName) {

            deviceName.textContent =
                "No Protogen";

        }

        disconnected?.classList.remove(
            "hidden"
        );

        connectedHome?.classList.add(
            "hidden"
        );

    }

    else {

        if (connectionIcon) {

            connectionIcon.src =
                "disconnected.png";

        }

        if (connectionText) {

            connectionText.textContent =
                "Not connected";

        }

        if (topDot) {

            topDot.className =
                "status-dot red";

        }

        if (topText) {

            topText.textContent =
                "Not connected";

        }

        if (deviceName) {

            deviceName.textContent =
                "No Protogen";

        }

        disconnected?.classList.remove(
            "hidden"
        );

        connectedHome?.classList.add(
            "hidden"
        );

    }

}


/* =========================================================
   FACE NAME
   ========================================================= */

function faceName(face) {

    if (!face) {
        return "Unknown";
    }

    return (
        face.name ||
        face.Name ||
        face.id ||
        "Unnamed Face"
    );

}


/* =========================================================
   GET FACE PIXELS
   ========================================================= */

function getPixels(face) {

    if (!face) {
        return null;
    }


    if (Array.isArray(face.pixels)) {
        return face.pixels;
    }


    if (Array.isArray(face.leds)) {
        return face.leds;
    }


    if (Array.isArray(face.matrix)) {
        return face.matrix;
    }


    if (Array.isArray(face.data)) {
        return face.data;
    }


    if (
        face.animations &&
        typeof face.animations === "object"
    ) {

        const animations =
            Object.values(
                face.animations
            );


        for (
            const animation
            of animations
        ) {

            if (
                animation &&
                Array.isArray(
                    animation.frames
                ) &&
                animation.frames.length
            ) {

                return animation.frames[0];

            }

        }

    }


    return null;

}


/* =========================================================
   PROCESS FACE DATA
   ========================================================= */

function processFaceData(data) {

    if (!data) {

        faces = [];

        renderAllFaces();

        return;
    }


    if (
        data.faces &&
        !Array.isArray(data.faces) &&
        typeof data.faces === "object"
    ) {

        faces =
            Object.entries(
                data.faces
            ).map(
                ([name, value]) => {

                    return {
                        name,
                        ...(value || {})
                    };

                }
            );

    }

    else if (
        Array.isArray(data.faces)
    ) {

        faces =
            data.faces;

    }

    else if (
        Array.isArray(data)
    ) {

        faces =
            data;

    }

    else {

        faces =
            Object.entries(data)
                .filter(
                    ([, value]) =>
                        value &&
                        typeof value === "object"
                )
                .map(
                    ([name, value]) => {

                        return {
                            name,
                            ...(value || {})
                        };

                    }
                );

    }


    faces =
        faces.map(
            (face, index) => {

                return {

                    ...face,

                    name:
                        faceName(face) ||
                        `Face ${index + 1}`

                };

            }
        );


    console.log(
        `Loaded ${faces.length} faces`
    );


    renderAllFaces();


    if (faces.length > 0) {

        const idle =
            faces.find(
                face =>
                    faceName(face)
                        .toLowerCase() ===
                    "idle"
            );


        setCurrentFace(
            idle || faces[0]
        );

    }

}


/* =========================================================
   LOCAL FACES
   ========================================================= */

async function loadLocalFaces() {

    try {

        const response =
            await fetch(
                "faces.json?cache=" +
                Date.now()
            );


        if (!response.ok) {

            throw new Error(
                `HTTP ${response.status}`
            );

        }


        const data =
            await response.json();


        processFaceData(
            data
        );


        return true;

    }

    catch (error) {

        console.warn(
            "No local faces.json:",
            error.message
        );

        return false;

    }

}


/* =========================================================
   SUPABASE CONFIG
   ========================================================= */

function getSupabaseConfig() {

    const url =
        window.SUPABASE_URL ||
        (
            typeof SUPABASE_URL !==
            "undefined"
                ? SUPABASE_URL
                : ""
        );


    const key =
        window.SUPABASE_ANON_KEY ||
        (
            typeof SUPABASE_ANON_KEY !==
            "undefined"
                ? SUPABASE_ANON_KEY
                : ""
        );


    return {
        url:
            String(url).replace(
                /\/+$/,
                ""
            ),

        key:
            String(key).trim()
    };

}


/* =========================================================
   SUPABASE REQUEST
   ========================================================= */

async function supabaseRequest(
    path,
    options = {}
) {

    const {
        url,
        key
    } =
        getSupabaseConfig();


    if (!url) {

        throw new Error(
            "SUPABASE_URL is not defined"
        );

    }


    if (!key) {

        throw new Error(
            "SUPABASE_ANON_KEY is not defined"
        );

    }


    const response =
        await fetch(
            url +
            "/rest/v1/" +
            path,
            {

                ...options,

                headers: {

                    "apikey":
                        key,

                    "Authorization":
                        "Bearer " + key,

                    "Content-Type":
                        "application/json",

                    ...(options.headers || {})

                }

            }
        );


    const text =
        await response.text();


    if (!response.ok) {

        let message =
            text;


        try {

            const json =
                JSON.parse(text);


            message =
                json.message ||
                json.error ||
                json.hint ||
                text;

        }

        catch {
        }


        throw new Error(
            message ||
            `Supabase HTTP ${response.status}`
        );

    }


    if (!text) {
        return null;
    }


    try {

        return JSON.parse(text);

    }

    catch {

        return text;

    }

}


/* =========================================================
   SUPABASE TABLE CONFIGURATION
   ========================================================= */

/*
   YOUR SUPABASE SCREENSHOT SHOWS:

       protogen_project
       face_projects

   We use protogen_project FIRST.
*/

const CLOUD_TABLES = [

    "protogen_project",

    "face_projects"

];


/*
   Possible JSON/data columns.
*/

const CLOUD_DATA_FIELDS = [

    "project_data",
    "data",
    "faces_json",
    "json_data",
    "project_json",
    "content",
    "faces"

];


/*
   Possible name columns.
*/

const CLOUD_NAME_FIELDS = [

    "project_name",
    "name",
    "title",
    "filename"

];


/* =========================================================
   CLOUD VALUE PARSER
   ========================================================= */

function parseCloudValue(value) {

    if (
        value === null ||
        value === undefined
    ) {

        return null;

    }


    if (
        typeof value === "object"
    ) {

        return value;

    }


    if (
        typeof value === "string"
    ) {

        try {

            return JSON.parse(value);

        }

        catch {

            return null;

        }

    }


    return null;

}


/* =========================================================
   EXTRACT CLOUD PROJECT
   ========================================================= */

function extractCloudProject(row) {

    if (
        !row ||
        typeof row !== "object"
    ) {

        return null;

    }


    /*
       First try known JSON columns.
    */

    for (
        const field
        of CLOUD_DATA_FIELDS
    ) {

        if (
            Object.prototype.hasOwnProperty.call(
                row,
                field
            )
        ) {

            const parsed =
                parseCloudValue(
                    row[field]
                );


            if (parsed) {

                return parsed;

            }

        }

    }


    /*
       If the row itself contains faces,
       use it directly.
    */

    if (
        row.faces &&
        typeof row.faces === "object"
    ) {

        return {

            faces:
                row.faces

        };

    }


    if (
        row.data &&
        typeof row.data === "object"
    ) {

        return row.data;

    }


    return null;

}


/* =========================================================
   LOAD FROM SUPABASE
   ========================================================= */

async function loadCloudFaces() {

    const status =
        $("uploadStatus");


    let lastError =
        null;


    for (
        const table
        of CLOUD_TABLES
    ) {

        try {

            console.log(
                "Trying Supabase table:",
                table
            );


            const rows =
                await supabaseRequest(
                    `${table}?select=*`,
                    {
                        method: "GET"
                    }
                );


            if (
                !Array.isArray(rows)
            ) {

                continue;

            }


            for (
                const row
                of rows
            ) {

                const project =
                    extractCloudProject(
                        row
                    );


                if (project) {

                    processFaceData(
                        project
                    );


                    console.log(
                        "Loaded faces from Supabase:",
                        table
                    );


                    if (status) {

                        status.textContent =
                            `Cloud faces loaded from ${table}.`;

                    }


                    return true;

                }

            }

        }

        catch (error) {

            lastError =
                error;


            console.warn(
                `Could not load ${table}:`,
                error.message
            );

        }

    }


    if (lastError) {

        console.warn(
            "Supabase cloud loading failed:",
            lastError.message
        );

    }


    return false;

}


/* =========================================================
   UPLOAD TO SUPABASE
   ========================================================= */

async function uploadToCloudTable(
    table,
    data
) {

    let lastError =
        null;


    /*
       Try every likely column combination.

       This means the code can work whether
       your table uses project_data, data,
       faces_json, etc.
    */

    const candidates = [];


    for (
        const dataField
        of CLOUD_DATA_FIELDS
    ) {

        candidates.push({

            [dataField]:
                data

        });


        for (
            const nameField
            of CLOUD_NAME_FIELDS
        ) {

            candidates.push({

                [nameField]:
                    "faces.json",

                [dataField]:
                    data

            });

        }

    }


    for (
        const payload
        of candidates
    ) {

        try {

            console.log(
                "Trying upload:",
                table,
                payload
            );


            const result =
                await supabaseRequest(
                    table,
                    {

                        method:
                            "POST",

                        headers: {

                            "Prefer":
                                "return=representation"

                        },

                        body:
                            JSON.stringify(
                                payload
                            )

                    }
                );


            return result;

        }

        catch (error) {

            lastError =
                error;


            const message =
                String(
                    error.message ||
                    ""
                ).toLowerCase();


            /*
               These errors mean the guessed
               column doesn't exist.

               Keep trying the next column.
            */

            const columnProblem =

                message.includes(
                    "column"
                )

                ||

                message.includes(
                    "schema cache"
                )

                ||

                message.includes(
                    "could not find"
                )

                ||

                message.includes(
                    "does not exist"
                )

                ||

                message.includes(
                    "not found"
                );


            if (!columnProblem) {

                throw error;

            }

        }

    }


    throw (
        lastError ||
        new Error(
            `No compatible columns were found in ${table}.`
        )
    );

}


/* =========================================================
   LOAD FACES
   ========================================================= */

async function loadFaces() {

    /*
       Local faces.json is preferred.
    */

    const loaded =
        await loadLocalFaces();


    if (loaded) {

        return;

    }


    /*
       If no local file exists,
       try Supabase.
    */

    await loadCloudFaces();

}


/* =========================================================
   LED PREVIEW
   ========================================================= */

function makeLedPreview(face) {

    const wrapper =
        document.createElement(
            "div"
        );


    wrapper.className =
        "protogen-led-preview";


    const pixels =
        getPixels(face);


    if (!pixels) {

        wrapper.innerHTML = `
            <span style="
                color:#66707c;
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
        64;


    let height =
        Number(face.height) ||
        Number(face.rows) ||
        32;


    /*
       2D matrix.
    */

    if (
        Array.isArray(pixels) &&
        Array.isArray(pixels[0])
    ) {

        rows =
            pixels;


        height =
            rows.length;


        width =
            Math.max(
                ...rows.map(
                    row =>
                        Array.isArray(row)
                            ? row.length
                            : 0
                )
            );

    }

    else {

        /*
           Flat array.
        */

        for (
            let y = 0;
            y < height;
            y++
        ) {

            rows.push(
                pixels.slice(
                    y * width,
                    (y + 1) * width
                )
            );

        }

    }


    const matrix =
        document.createElement(
            "div"
        );


    matrix.className =
        "led-matrix";


    matrix.style.gridTemplateColumns =
        `repeat(${width}, minmax(0, 1fr))`;


    matrix.style.gridTemplateRows =
        `repeat(${height}, minmax(0, 1fr))`;


    matrix.style.width =
        "100%";


    matrix.style.height =
        "100%";


    matrix.style.aspectRatio =
        `${width} / ${height}`;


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
                document.createElement(
                    "div"
                );


            pixel.className =
                "led-pixel";


            const value =
                rows[y]?.[x];


            let brightness = 0;


            if (
                Array.isArray(value)
            ) {

                const r =
                    Number(value[0]) || 0;

                const g =
                    Number(value[1]) || 0;

                const b =
                    Number(value[2]) || 0;


                brightness =
                    r + g + b;


                if (
                    brightness > 0
                ) {

                    pixel.classList.add(
                        "on"
                    );


                    pixel.style.background =
                        `rgb(${r},${g},${b})`;


                    pixel.style.boxShadow =
                        `0 0 5px rgb(${r},${g},${b})`;

                }

            }

            else if (
                value === true ||
                value === 1 ||
                value === "1"
            ) {

                brightness =
                    255;


                pixel.classList.add(
                    "on"
                );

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
   FACE CARD
   ========================================================= */

function createFaceCard(
    face,
    manual = false
) {

    const card =
        document.createElement(
            "div"
        );


    card.className =
        "face-card";


    const preview =
        document.createElement(
            "div"
        );


    preview.className =
        "face-card-preview";


    preview.appendChild(
        makeLedPreview(face)
    );


    card.appendChild(
        preview
    );


    const name =
        document.createElement(
            "div"
        );


    name.className =
        "face-card-name";


    name.textContent =
        faceName(face);


    card.appendChild(
        name
    );


    if (face.description) {

        const description =
            document.createElement(
                "div"
            );


        description.className =
            "face-card-description";


        description.textContent =
            face.description;


        card.appendChild(
            description
        );

    }


    card.addEventListener(
        "click",
        () => {

            if (manual) {

                setCurrentFace(
                    face
                );


                sendFaceToProtogen(
                    face
                );

            }

            else {

                openFaceModal(
                    face
                );

            }

        }
    );


    return card;

}


/* =========================================================
   RENDER
   ========================================================= */

function renderFaces() {

    const grid =
        $("faceGrid");


    if (!grid) {
        return;
    }


    grid.innerHTML =
        "";


    if (!faces.length) {

        grid.innerHTML = `
            <div class="panel">
                No faces found.
                Upload or load your faces.json.
            </div>
        `;


        return;

    }


    faces.forEach(
        face => {

            grid.appendChild(
                createFaceCard(
                    face,
                    false
                )
            );

        }
    );

}


function renderManualFaces() {

    const grid =
        $("manualGrid");


    if (!grid) {
        return;
    }


    grid.innerHTML =
        "";


    if (!faces.length) {

        grid.innerHTML = `
            <div class="panel">
                No faces found.
            </div>
        `;


        return;

    }


    faces.forEach(
        face => {

            grid.appendChild(
                createFaceCard(
                    face,
                    true
                )
            );

        }
    );

}


function renderAllFaces() {

    renderFaces();

    renderManualFaces();

}


/* =========================================================
   CURRENT FACE
   ========================================================= */

function setCurrentFace(face) {

    if (!face) {
        return;
    }


    currentFace =
        face;


    const name =
        faceName(face);


    if ($("currentFaceName")) {

        $("currentFaceName").textContent =
            name;

    }


    if ($("cameraExpression")) {

        $("cameraExpression").textContent =
            name;

    }


    const currentPreview =
        $("currentFacePreview");


    if (currentPreview) {

        currentPreview.innerHTML =
            "";


        currentPreview.appendChild(
            makeLedPreview(face)
        );

    }


    const cameraPreview =
        $("cameraPreview");


    if (cameraPreview) {

        cameraPreview.innerHTML =
            "";


        cameraPreview.appendChild(
            makeLedPreview(face)
        );

    }

}


/* =========================================================
   MODAL
   ========================================================= */

function openFaceModal(face) {

    currentFace =
        face;


    if ($("modalName")) {

        $("modalName").textContent =
            faceName(face);

    }


    const preview =
        $("modalPreview");


    if (preview) {

        preview.innerHTML =
            "";


        preview.appendChild(
            makeLedPreview(face)
        );

    }


    $("modal")?.classList.remove(
        "hidden"
    );

}


safeOn(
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
                "modal-background"
            )
        ) {

            $("modal")?.classList.add(
                "hidden"
            );

        }

    }
);


safeOn(
    "useFace",
    "click",
    () => {

        if (!currentFace) {
            return;
        }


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

safeOn(
    "cameraMode",
    "click",
    () => {

        currentMode =
            "camera";


        $("cameraMode")
            ?.classList.add(
                "active"
            );


        $("manualMode")
            ?.classList.remove(
                "active"
            );


        if ($("modeText")) {

            $("modeText").textContent =
                "Camera mode active.";

        }


        sendModeToProtogen(
            "camera"
        );

    }
);


safeOn(
    "manualMode",
    "click",
    () => {

        currentMode =
            "manual";


        $("manualMode")
            ?.classList.add(
                "active"
            );


        $("cameraMode")
            ?.classList.remove(
                "active"
            );


        if ($("modeText")) {

            $("modeText").textContent =
                "Manual mode active.";

        }


        sendModeToProtogen(
            "manual"
        );

    }
);


/* =========================================================
   ESP32 PLACEHOLDERS
   ========================================================= */

function sendFaceToProtogen(face) {

    console.log(
        "Would send face to ESP32:",
        faceName(face)
    );

}


function sendModeToProtogen(mode) {

    console.log(
        "Would send mode to ESP32:",
        mode
    );

}


/* =========================================================
   FILE SELECT
   ========================================================= */

safeOn(
    "faceFile",
    "change",
    async event => {

        selectedFile =
            event.target.files?.[0] ||
            null;


        if (!selectedFile) {

            if ($("fileName")) {

                $("fileName").textContent =
                    "No file chosen";

            }


            if ($("faceCount")) {

                $("faceCount").textContent =
                    "No file selected.";

            }


            return;

        }


        if ($("fileName")) {

            $("fileName").textContent =
                selectedFile.name;

        }


        try {

            const text =
                await selectedFile.text();


            const data =
                JSON.parse(text);


            let tempFaces = [];


            if (
                data.faces &&
                typeof data.faces === "object" &&
                !Array.isArray(data.faces)
            ) {

                tempFaces =
                    Object.values(
                        data.faces
                    );

            }

            else if (
                Array.isArray(data.faces)
            ) {

                tempFaces =
                    data.faces;

            }

            else if (
                Array.isArray(data)
            ) {

                tempFaces =
                    data;

            }


            if ($("faceCount")) {

                $("faceCount").textContent =
                    `${selectedFile.name} — ${tempFaces.length} faces found.`;

            }

        }

        catch (error) {

            if ($("faceCount")) {

                $("faceCount").textContent =
                    "Invalid faces.json";

            }


            console.error(
                error
            );

        }

    }
);


/* =========================================================
   UPLOAD
   ========================================================= */

safeOn(
    "uploadButton",
    "click",
    uploadProject
);


async function uploadProject() {

    const status =
        $("uploadStatus");


    if (status) {

        status.textContent =
            "";

    }


    if (!selectedFile) {

        if (status) {

            status.textContent =
                "Choose faces.json first.";

        }

        return;

    }


    const pin =
        $("uploadPin")
            ?.value
            .trim();


    if (pin !== "1010") {

        if (status) {

            status.textContent =
                "Incorrect upload code.";

        }

        return;

    }


    let data;


    try {

        if (status) {

            status.textContent =
                "Reading faces.json...";

        }


        data =
            JSON.parse(
                await selectedFile.text()
            );

    }

    catch (error) {

        if (status) {

            status.textContent =
                "Invalid faces.json.";

        }


        console.error(
            error
        );

        return;

    }


    const config =
        getSupabaseConfig();


    if (!config.url) {

        if (status) {

            status.textContent =
                "SUPABASE_URL is missing from config.js.";

        }

        return;

    }


    if (!config.key) {

        if (status) {

            status.textContent =
                "SUPABASE_ANON_KEY is missing from config.js.";

        }

        return;

    }


    if (status) {

        status.textContent =
            "Uploading faces.json to Supabase...";

    }


    let lastError =
        null;


    /*
       IMPORTANT:

       protogen_project is tried FIRST
       because that is the table shown
       in your Supabase screenshot.
    */

    for (
        const table
        of CLOUD_TABLES
    ) {

        try {

            console.log(
                "Uploading to:",
                table
            );


            await uploadToCloudTable(
                table,
                data
            );


            if (status) {

                status.textContent =
                    `Upload complete — saved to ${table}.`;

            }


            console.log(
                "Uploaded faces.json to:",
                table
            );


            /*
               Immediately show the uploaded
               project in the interface.
            */

            processFaceData(
                data
            );


            return;

        }

        catch (error) {

            lastError =
                error;


            console.warn(
                `Upload to ${table} failed:`,
                error.message
            );

        }

    }


    if (status) {

        status.textContent =
            "Supabase upload failed: " +
            (
                lastError?.message ||
                "Unknown error"
            );

    }


    console.error(
        "Supabase upload failed:",
        lastError
    );

}


/* =========================================================
   RELOAD
   ========================================================= */

safeOn(
    "reloadFaces",
    "click",
    loadFaces
);


/* =========================================================
   SETTINGS
   ========================================================= */

safeOn(
    "settingsButton",
    "click",
    () => {

        alert(
            "Protogen Control Settings\n\n" +
            "ESP32 Bluetooth controls will be added here."
        );

    }
);


/* =========================================================
   START
   ========================================================= */

installPreviewSizing();

autoSizeProtogenImages();


setConnectionState(
    "viewing"
);


showPage(
    "home"
);


loadFaces();


/* =========================================================
   WATCH FOR NEW FACE ELEMENTS
   ========================================================= */

const previewObserver =
    new MutationObserver(
        mutations => {

            for (
                const mutation
                of mutations
            ) {

                if (
                    mutation.addedNodes.length
                ) {

                    autoSizeProtogenImages();

                    break;

                }

            }

        }
    );


if (document.body) {

    previewObserver.observe(
        document.body,
        {
            childList: true,
            subtree: true
        }
    );

}