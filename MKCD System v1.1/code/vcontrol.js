autowatch = 0
outlets = 1
inlets = 1

setinletassist(0, "Functions in")

function recallVoices(args) {
    args = args.split(" ");
    total = parseInt(args[0]);
    change = parseInt(args[1]);
    slot = parseInt(args[2]);
    if(change > 0) total-=change
    for(i=1; i<=total; i++) {
        outlet(0,"recall","poly."+i,slot);
    }
}

function store(slot) {
    slot = parseInt(slot);
    outlet(0,"store",slot);
}

function test(i) {
    post(i);
    post(typeof i);
}