autowatch = 1;
outlets = 2;
inlets = 1;

var gsDict = new Dict("GlobalSettings");

var loader = {
    recall: function (args) {
        var {slot,path} = helpers.parseArgs(args);
        outlet(0,"recall",path,slot);
    },
    enable: function (args) {
        var {slot,path} = helpers.parseArgs(args);
        outlet(0,"active",path,1);
    },
    disable: function (args) {
        var {slot,path} = helpers.parseArgs(args);
        outlet(0,"active",path,0);
    },
    readagain: function () {
        outlet(0,"readagain");
    },
    read: function (args) {
        var {slot,path} = helpers.parseArgs(args);
        outlet(0,"read",path);
    }
}

var saver = {  
    save: function (args) {
        var {slot,path} = helpers.parseArgs(args);
        outlet(0, "write",path);
    },
    saveagain: function () {
        outlet(0, "writeagain");
    },
    store: function (args) {
        var {slot,path} = helpers.parseArgs(args);
        outlet(0, "store",slot);
    },
    setPriority: function (args,priority) {
        var {path} = helpers.parseArgs(args);
		outlet(0, "priority",path,priority);
        return;
    },
}

var helpers = {
    parseArgs: function (args) {
        try{   
            if(!args) throw 'No arguments supplied';
            if(!args.slot) args.slot = 1;
            if(!args.path) args.path = "";
            return args;
        } catch(e) {
            post(e);
        }
    },
    parseSettings: function (obj,str) {
        for(key in obj) {
            const value = obj[key];
            newStr = str + "::" + key;
            if(typeof value === 'object' && value !== null) {
                this.parseSettings(value,newStr);
            } else if(typeof value === "number") {
                saver.setPriority({path: newStr},value);
            }
        }
    },
    checkJson: function (path) {
        var splitArr = path.split(".");
        var maxIdx = splitArr.length-1;
        if(splitArr[maxIdx].toLowerCase() !== "json") {
            path = path + ".json";
        }
        return path;
    },
}

var data = "";
var presetPath = "";

/* max functions */

function read(path) {
    var slot=1; // set slot here

    if(!path) return post("No path.");

    path = helpers.checkJson(path);
    //post(path);
    
    var preset = new Dict();
    preset.import_json(path);
    var presetObj = JSON.parse(preset.stringify());
    if(!presetObj.pattrstorage) return post("Not a pattrstorage json");

    loader.read({path:path});

    data = presetObj.pattrstorage.slots[slot].data;
    presetPath = path;
}

function load() {
    /*
    ~~~ ORDER ~~~

    0. read file
    1. get patch dps,mods,maxIns (done in max)
    2. make sure number of dps,mods,maxIns match
    -- for each dp --
    3. recall datapoints
    -- for each module --
    4. recall plugin voices
    5. reread preset
    6. disable voices
    7. load everything else
    8. enable voices

    ~~~~~~~~~~~~~

    */

    var abort = 0;

    var ver = data.ver[0];
    var curVer = gsDict.get("version")
    if(curVer) {
        if(ver < curVer) {
            post("PRESET FROM VERSION "+ver+" - LOADING MAY BE WERIRD");
        }
        else if(ver > curVer) {
            post("PRESET WAS SAVED ON VERION "+ver+" - CANNOT LOAD");
            abort = 1;
        }
    }

    if(abort) return;

    // saved state from json
    var maxIns = data["ioSetting::maxIns"][0];
    var dps = data.dps[0];
    var mods = data.mods[0];

    // current state of patcher
    var curMaxIns = gsDict.get("io::max");
    var curDps = gsDict.get("io::datas::count");
    var curMods = gsDict.get("mods::count");
	
    /* 
    need: 4 (saved)
    have: 3 (cur)
    4-3=1

    load first 3 slots

    need > have

    ----

    need: 2 (saved)
    have: 4 (cur)
    2-4=-2

    load all

    need <= have
    */
	
    var diffMaxIns = maxIns - curMaxIns;
    if(diffMaxIns > 0) post("Need more inputs than currently exist.");

    // Load dps
    var diffDps = dps - curDps;
    if(diffDps > 0) 
        dps = curDps;
    else if(diffDps < 0) {
        for(i=dps+1; i<=curDps; i++) {
            var blankDp = "dp"+i;
            outlet(1, blankDp,"dp-temp");
        }
    }
    for(i=1; i<=dps; i++) {
        curDp = "dp"+i;
        loader.recall({path: curDp});
    }

    // load Mods
    var diffMods = mods - curMods
    if(diffMods > 0) 
        mods = curMods;
    else if(diffMods < 0) {
        for(i=mods+1; i<=curMods; i++) {
            var blankMod = "m"+i;
            outlet(1, blankMod,"single-module");
        }
    }
    for(i=1; i<=mods; i++) {
        mod = "m"+i;
        var svPath = mod+"::plugin::SetVoices"
        var easyPath = mod+"::plugin::easy"

        loader.recall({path:svPath});
        loader.recall({path:easyPath+"::recallBlock"});

        loader.readagain();

        loader.disable({path:svPath});
        loader.disable({path:easyPath+"::recallBlock"});

        loader.recall({path:mod});

        loader.enable({path:svPath});
        loader.enable({path:easyPath+"::recallBlock"});  
    }
    
    return;
}

function write(path) {
    if(!path) return;
    saver.store({});
    saver.save({path:path});
    read(path);
}

function writeagain() {
    saver.store({});
    saver.saveagain();
}

// other functs // 

function setDefaultPreset() {
    if(!presetPath) return post("NO PRESET LOADED.");
    writeagain();
    gsDict.set("defaultPreset",presetPath);
    messnamed("saveGS","bang")
}

function getDefaultPreset() {
    var preset = gsDict.get("defaultPreset");
    if(!preset) return post("NO DEFINED DEFAULT PRESET.");
    read(preset);
    load();
}

function removeDefaultPreset() {
    if(!gsDict) return;
    gsDict.set("defaultPreset","");
    messnamed("saveGS","bang")
}

/*
function clearMods() {
    var curMods = gsDict.get("mods::count");
    for(i=1;i<=curMods;i++) {
        var cur = 'm'+i;
        outlet(1,curMods,"single-module")
    }
}
*/

function applyPrioritySettings(target) {
    var isDp = /^dp\d+$/.test(target);
    var isMod = /^m\d+$/.test(target);

    if(isDp) {
        // set settings to be recalled in each datapoint
        var settings = {
            code: -2,
            title: -1,
        }
        helpers.parseSettings(settings,target);
    } else if(isMod) {
        // set settings to be recalled in each module
        var settings = {
            threshLoad: -2,
            plugin: {
                semiDir: -8,
                semiVal: -8,
                chordVoicing: -6,
                direction: -6,
                octVal: -6,
                easyMode: -4,
                chordQual: -2,
                easy: {
                    recallBlock: -8,
                    //gateState: 2,
                },
                SetVoices: {
                    saveVoices: -2,
                    voiceBlock: -4,
                }
            },
            matrixing: {
                SynMod: {
                    "O1-N-Scale": -2,
                    "O2-N-Scale": -2,
                },
                PlgMod: {
                    "A-Scale": -2,
                    "B-Scale": -2,
                },
            },
        }
        helpers.parseSettings(settings,target);
    }
    
    return;
}