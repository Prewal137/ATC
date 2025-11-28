/*
    This file contains all the JavaScript logic for the Automata Toolkit.
    
    *** CHANGE LOG ***
    -   Changed DFA Layout: Switched DFA layout from 'physics' back
        to 'hierarchical' (left-to-right) to fix the tangled graph.
        Both NFA and DFA now use the same readable layout.
    -   Kept NFA Layout: Hierarchical (left-to-right).
    -   Kept DFA State Names: Uses original long names (e.g., "q0,q4,q6...").
    -   Kept Final States: Enhanced with thicker, blue border.
*/

document.addEventListener('DOMContentLoaded', () => {

    // --- 1. PAGE AND NAVIGATION LOGIC ---
    const navRegexBtn = document.getElementById('nav-regex-btn');
    const navManualBtn = document.getElementById('nav-manual-btn');
    const regexPage = document.getElementById('regex-generator-page');
    const manualPage = document.getElementById('manual-converter-page');

    navRegexBtn.onclick = () => {
        regexPage.style.display = 'block';
        manualPage.style.display = 'none';
        navRegexBtn.classList.add('active');
        navManualBtn.classList.remove('active');
    };
    navManualBtn.onclick = () => {
        manualPage.style.display = 'block';
        regexPage.style.display = 'none';
        navManualBtn.classList.add('active');
        navRegexBtn.classList.remove('active');
    };
    // Set initial page
    navRegexBtn.click();

    // --- 2. GLOBAL DATA & GRAPH OPTIONS ---
    // State for the manual NFA builder
    let manualNFA = {
        states: new Set(),
        alphabet: new Set(),
        transitions: {},
        startState: null,
        finalStates: new Set(),
    };

    // vis.js DataSets
    let nfaNodesManual = new vis.DataSet();
    let nfaEdgesManual = new vis.DataSet();
    let nfaNodesRegex = new vis.DataSet();
    let nfaEdgesRegex = new vis.DataSet();

    // *** UNIFIED Hierarchical graph options for BOTH NFA and DFA ***
    const graphOptions = {
        layout: {
            hierarchical: {
                enabled: true,
                direction: 'LR',
                sortMethod: 'directed',
                levelSeparation: 200, // More space between levels
                nodeSpacing: 150,     // More space between nodes on same level
                shakeTowards: 'roots' // Tries to make a cleaner tree
            }
        },
        edges: {
            arrows: 'to',
            font: { align: 'top' },
            smooth: { type: 'cubicBezier', forceDirection: 'horizontal', roundness: 0.4 }
        },
        nodes: {
            shape: 'circle',
            font: { size: 18 }
        },
        physics: {
            enabled: false // CRITICAL: Disable physics when using hierarchical
        },
        interaction: {
            dragNodes: true
        }
    };

    // --- 3. GRAPH INITIALIZATION ---
    // Manual Page Graphs (Both use hierarchical options now)
    const nfaGraphManualContainer = document.getElementById('nfa-graph-manual');
    const dfaGraphManualContainer = document.getElementById('dfa-graph-manual');
    const nfaNetworkManual = new vis.Network(nfaGraphManualContainer, { nodes: nfaNodesManual, edges: nfaEdgesManual }, graphOptions);
    const dfaNetworkManual = new vis.Network(dfaGraphManualContainer, {}, graphOptions); // Initialize empty, apply options later

    // Regex Page Graphs (Both use hierarchical options now)
    const nfaGraphRegexContainer = document.getElementById('nfa-graph-regex');
    const dfaGraphRegexContainer = document.getElementById('dfa-graph-regex');
    const nfaNetworkRegex = new vis.Network(nfaGraphRegexContainer, { nodes: nfaNodesRegex, edges: nfaEdgesRegex }, graphOptions);
    const dfaNetworkRegex = new vis.Network(dfaGraphRegexContainer, {}, graphOptions); // Initialize empty, apply options later
    
    // --- 4. MANUAL NFA BUILDER EVENT LISTENERS ---
    
    const stateInput = document.getElementById('state-input');
    const startStateInput = document.getElementById('start-state-input');
    const finalStateInput = document.getElementById('final-state-input');
    const fromStateInput = document.getElementById('from-state');
    const symbolInput = document.getElementById('transition-symbol');
    const toStateInput = document.getElementById('to-state');
    const addStateBtn = document.getElementById('add-state-btn');
    const setStartBtn = document.getElementById('set-start-btn');
    const addFinalBtn = document.getElementById('add-final-btn');
    const addTransitionBtn = document.getElementById('add-transition-btn');
    const convertBtnManual = document.getElementById('convert-btn-manual');
    const dfaTableManualContainer = document.getElementById('dfa-table-manual');

    addStateBtn.onclick = () => {
        const state = stateInput.value;
        if (state) {
            manualNFA.states.add(state);
            stateInput.value = '';
            drawNFA(manualNFA, nfaNodesManual, nfaEdgesManual);
        }
    };
    setStartBtn.onclick = () => {
        const state = startStateInput.value;
        if (manualNFA.states.has(state)) {
            manualNFA.startState = state;
            startStateInput.value = '';
            drawNFA(manualNFA, nfaNodesManual, nfaEdgesManual);
        } else { alert("State does not exist."); }
    };
    addFinalBtn.onclick = () => {
        const state = finalStateInput.value;
        if (manualNFA.states.has(state)) {
            manualNFA.finalStates.add(state);
            finalStateInput.value = '';
            drawNFA(manualNFA, nfaNodesManual, nfaEdgesManual);
        } else { alert("State does not exist."); }
    };
    addTransitionBtn.onclick = () => {
        const from = fromStateInput.value;
        let symbol = symbolInput.value;
        const to = toStateInput.value;
        if (symbol === 'ε' || symbol === '') symbol = 'e';

        if (manualNFA.states.has(from) && manualNFA.states.has(to) && symbol) {
            if (symbol !== 'e') manualNFA.alphabet.add(symbol);
            if (!manualNFA.transitions[from]) manualNFA.transitions[from] = {};
            if (!manualNFA.transitions[from][symbol]) manualNFA.transitions[from][symbol] = [];
            manualNFA.transitions[from][symbol].push(to);
            fromStateInput.value = ''; symbolInput.value = ''; toStateInput.value = '';
            drawNFA(manualNFA, nfaNodesManual, nfaEdgesManual);
        } else { alert("Invalid states or symbol."); }
    };

    convertBtnManual.onclick = () => {
        if (!manualNFA.startState) {
            alert("Please set a start state first.");
            return;
        }
        const dfa = runNFAtoDFAConversion(manualNFA);
        drawDFA(dfa, dfaNetworkManual);
        drawDFATable(dfa, dfaTableManualContainer);
    };

    // --- 5. REGEX GENERATOR EVENT LISTENER ---
    
    const regexInput = document.getElementById('regex-input');
    const regexGenerateBtn = document.getElementById('regex-generate-btn');
    const dfaTableRegexContainer = document.getElementById('dfa-table-regex');

    regexGenerateBtn.onclick = () => {
        console.log("Generate button clicked!"); // Debugging
        const regex = regexInput.value;
        if (!regex) {
            alert("Please enter a regular expression.");
            return;
        }
        
        try {
            console.log("Attempting NFA generation..."); // Debugging
            // 1. Generate NFA from Regex
            const nfa = convertRegexToNFA(regex); 
             console.log("NFA generated:", nfa); // Debugging

             console.log("Attempting NFA drawing..."); // Debugging
            // 2. Draw the generated NFA
            drawNFA(nfa, nfaNodesRegex, nfaEdgesRegex); 
             console.log("NFA drawn."); // Debugging

             console.log("Attempting DFA conversion..."); // Debugging
            // 3. Convert the new NFA to a DFA
            const dfa = runNFAtoDFAConversion(nfa);
             console.log("DFA converted:", dfa); // Debugging

             console.log("Attempting DFA drawing..."); // Debugging
            // 4. Draw the final DFA graph and table
            drawDFA(dfa, dfaNetworkRegex);
            drawDFATable(dfa, dfaTableRegexContainer);
             console.log("DFA drawn."); // Debugging
            
        } catch (e) {
            alert("Error: " + e.message);
            console.error("Detailed Error:", e); // Log the full error
        }
    };


    // --- 6. CORE LOGIC (NFA TO DFA CONVERTER) ---

    function getEpsilonClosure(stateSet, nfaTransitions) {
        let closure = new Set(stateSet);
        let stack = [...stateSet];
        while (stack.length > 0) {
            let currentState = stack.pop();
            if (nfaTransitions[currentState] && nfaTransitions[currentState]['e']) {
                nfaTransitions[currentState]['e'].forEach(nextState => {
                    if (!closure.has(nextState)) {
                        closure.add(nextState);
                        stack.push(nextState);
                    }
                });
            }
        }
        return closure;
    }

    function move(stateSet, symbol, nfaTransitions) {
        let reachableStates = new Set();
        stateSet.forEach(state => {
            if (nfaTransitions[state] && nfaTransitions[state][symbol]) {
                nfaTransitions[state][symbol].forEach(nextState => {
                    reachableStates.add(nextState);
                });
            }
        });
        return reachableStates;
    }

    /**
     * Converts NFA to DFA using the original long state names.
     */
    function runNFAtoDFAConversion(nfa) {
        let dfa = {
            states: new Set(),
            alphabet: nfa.alphabet,
            transitions: {},
            startState: null,
            finalStates: new Set(),
        };

        let queue = []; 
        let processedStates = new Map(); // Key: "q0,q4,q8", Value: The *Set* {q0, q4, q8}

        // 1. Create the start state
        let startStateSet = getEpsilonClosure(new Set([nfa.startState]), nfa.transitions);
        let startStateString = stateSetToString(startStateSet); // Use the string as the name

        dfa.startState = startStateString; // Set the long name as start state
        dfa.states.add(startStateString);
        queue.push(startStateSet); // Queue holds the Set
        processedStates.set(startStateString, startStateSet); // Map string name to the Set

        // 2. Process the queue
        while (queue.length > 0) {
            let currentStateSet = queue.shift();
            let currentStateString = stateSetToString(currentStateSet); // Current state's long name

            // Check if this state is final
            if (isFinalState(currentStateSet, nfa.finalStates)) {
                dfa.finalStates.add(currentStateString); // Add the long name
            }

            // For each symbol...
            nfa.alphabet.forEach(symbol => {
                let moveSet = move(currentStateSet, symbol, nfa.transitions);
                let nextStateSet = getEpsilonClosure(moveSet, nfa.transitions);

                if (nextStateSet.size > 0) {
                    let nextStateString = stateSetToString(nextStateSet); // Next state's long name

                    // If this is a brand new state...
                    if (!processedStates.has(nextStateString)) {
                        dfa.states.add(nextStateString); // Add the long name
                        queue.push(nextStateSet);
                        processedStates.set(nextStateString, nextStateSet);
                    }
                    
                    // Create the transition using the long names
                    if (!dfa.transitions[currentStateString]) {
                        dfa.transitions[currentStateString] = {};
                    }
                    dfa.transitions[currentStateString][symbol] = nextStateString;
                }
            });
        }
        return dfa;
    }


    // --- 7. REGEX PARSER AND NFA BUILDER ---

    function preprocessRegex(regex) {
        let newRegex = '';
        for (let i = 0; i < regex.length; i++) {
            let char = regex[i];
            newRegex += char;
            
            if (i + 1 < regex.length) {
                let nextChar = regex[i + 1];
                if ( (/[a-zA-Z0-9e]/.test(char) && /[a-zA-Z0-9e]/.test(nextChar)) ||
                     (/[a-zA-Z0-9e]/.test(char) && nextChar === '(') ||
                     (char === ')' && /[a-zA-Z0-9e]/.test(nextChar)) ||
                     (char === '*' && /[a-zA-Z0-9e]/.test(nextChar)) ||
                     (char === '*' && nextChar === '(') ||
                     (char === ')' && nextChar === '(') ) {
                    newRegex += '.';
                }
            }
        }
        return newRegex;
    }

    function regexToPostfix(regex) {
        const precedence = { '|': 1, '.': 2, '*': 3 };
        let output = '';
        let stack = [];

        for (const char of regex) {
            if (/[a-zA-Z0-9e]/.test(char)) {
                output += char;
            } else if (char === '(') {
                stack.push(char);
            } else if (char === ')') {
                while (stack.length > 0 && stack[stack.length - 1] !== '(') {
                    output += stack.pop();
                }
                stack.pop();
            } else { 
                while (stack.length > 0 && 
                       stack[stack.length - 1] !== '(' && 
                       precedence[stack[stack.length - 1]] >= precedence[char]) {
                    output += stack.pop();
                }
                stack.push(char);
            }
        }
        while (stack.length > 0) {
            output += stack.pop();
        }
        return output;
    }

    function convertRegexToNFA(regex) {
        const preprocessed = preprocessRegex(regex.replace(/\s/g, ''));
        if (!preprocessed) throw new Error("Regex is empty.");
        const postfix = regexToPostfix(preprocessed);
        if (!postfix) throw new Error("Could not convert regex to postfix.");
        
        let stateCounter = 0;
        let nfaStack = [];
        let newNFA = {
            states: new Set(),
            alphabet: new Set(),
            transitions: {},
            startState: null,
            finalStates: new Set(),
        };

        function newState() {
            const state = 'q' + stateCounter++;
            newNFA.states.add(state);
            return state;
        }

        function addEpsilon(from, to) {
            if (!newNFA.transitions[from]) newNFA.transitions[from] = {};
            if (!newNFA.transitions[from]['e']) newNFA.transitions[from]['e'] = [];
            newNFA.transitions[from]['e'].push(to);
        }

        for (const char of postfix) {
            if (char === '*') {
                const nfa1 = nfaStack.pop();
                const start = newState();
                const final = newState();
                addEpsilon(start, final); 
                addEpsilon(start, nfa1.startState);
                addEpsilon(nfa1.finalStates[0], nfa1.startState); 
                addEpsilon(nfa1.finalStates[0], final); 
                nfaStack.push({ startState: start, finalStates: [final] });
            } else if (char === '|') {
                const nfa2 = nfaStack.pop();
                const nfa1 = nfaStack.pop();
                const start = newState();
                const final = newState();
                addEpsilon(start, nfa1.startState);
                addEpsilon(start, nfa2.startState);
                addEpsilon(nfa1.finalStates[0], final);
                addEpsilon(nfa2.finalStates[0], final);
                nfaStack.push({ startState: start, finalStates: [final] });
            } else if (char === '.') {
                const nfa2 = nfaStack.pop();
                const nfa1 = nfaStack.pop();
                addEpsilon(nfa1.finalStates[0], nfa2.startState);
                nfaStack.push({ startState: nfa1.startState, finalStates: nfa2.finalStates });
            } else {
                const start = newState();
                const final = newState();
                if (char !== 'e') {
                    newNFA.alphabet.add(char);
                    if (!newNFA.transitions[start]) newNFA.transitions[start] = {};
                    newNFA.transitions[start][char] = [final];
                } else {
                    addEpsilon(start, final);
                }
                nfaStack.push({ startState: start, finalStates: [final] });
            }
        }

        const finalNFA = nfaStack.pop();
        if (nfaStack.length > 0) throw new Error("Invalid regex, stack not empty.");
        newNFA.startState = finalNFA.startState;
        newNFA.finalStates = new Set(finalNFA.finalStates);
        
        return newNFA;
    }


    // --- 8. RE-USABLE DRAWING & HELPER FUNCTIONS ---

    /**
     * Draws an NFA graph with hierarchical layout and enhanced final states.
     */
    function drawNFA(nfa, nfaNodes, nfaEdges) {
        let newNodes = [];
        let newEdges = [];
        
        // Start Arrow
        if (nfa.startState) {
            const startArrowId = 'start_arrow_nfa';
            newNodes.push({
                id: startArrowId, label: 'START', shape: 'text', color: '#333',
                physics: false, fixed: true 
            });
            newEdges.push({
                from: startArrowId, to: nfa.startState, arrows: 'to',
                color: 'black', smooth: false
            });
        }

        nfa.states.forEach(state => {
            let node = { id: state, label: state };
            
            // --- ENHANCED FINAL STATE ---
            if (nfa.finalStates.has(state)) {
                node.shape = 'doubleCircle'; 
                node.borderWidth = 4; // Make border thicker
                if (!node.color) node.color = {};
                if (!node.color.highlight) node.color.highlight = {};
                node.color.border = '#2B7CE9'; // Distinct blue border
                node.color.highlight.border = '#1E58A0'; // Darker blue on highlight
            }
            // --- END ENHANCEMENT ---
            
            // Apply start state styling *after* final state styling
            if (state === nfa.startState) {
                if (!node.color) node.color = {};
                if (!node.color.highlight) node.color.highlight = {};
                 
                node.color.background = '#90EE90';
                node.color.highlight.background = '#d4edda';
                node.color.border = node.color.border || '#155724'; 
                node.color.highlight.border = node.color.highlight.border || '#155724';
                node.borderWidth = Math.max(node.borderWidth || 0, 3); 
            }
            
            newNodes.push(node);
        });

        for (const fromState in nfa.transitions) {
            for (const symbol in nfa.transitions[fromState]) {
                nfa.transitions[fromState][symbol].forEach(toState => {
                    let edgeLabel = (symbol === 'e') ? 'ε' : symbol;
                    newEdges.push({ from: fromState, to: toState, label: edgeLabel });
                });
            }
        }

        const network = (nfaNodes === nfaNodesManual) ? nfaNetworkManual : nfaNetworkRegex;
        network.setOptions(graphOptions); // Use unified hierarchical options
        network.setData({ nodes: newNodes, edges: newEdges });
    }

    /**
     * *** UPDATED FUNCTION ***
     * Draws a DFA graph with hierarchical layout and enhanced final states.
     */
    function drawDFA(dfa, dfaNetwork) {
        let newNodes = [];
        let newEdges = [];
        
        // Start Arrow
        if (dfa.startState) {
            const startArrowId = 'start_arrow_dfa';
            newNodes.push({
                id: startArrowId, label: 'START', shape: 'text', color: '#333',
                physics: false, fixed: true 
            });
            newEdges.push({
                from: startArrowId, to: dfa.startState, arrows: 'to',
                color: 'black', smooth: false
            });
        }
        
        dfa.states.forEach(state => {
            // State name is now the long version "q0,q4,..."
            let node = { id: state, label: state }; 

            // --- ENHANCED FINAL STATE ---
            if (dfa.finalStates.has(state)) {
                node.shape = 'doubleCircle';
                node.borderWidth = 4; // Make border thicker
                if (!node.color) node.color = {};
                if (!node.color.highlight) node.color.highlight = {};
                node.color.border = '#2B7CE9'; // Distinct blue border
                node.color.highlight.border = '#1E58A0'; // Darker blue on highlight
            }
            // --- END ENHANCEMENT ---

            // Apply start state styling *after* final state styling
            if (state === dfa.startState) {
                if (!node.color) node.color = {};
                if (!node.color.highlight) node.color.highlight = {};

                node.color.background = '#90EE90';
                node.color.highlight.background = '#d4edda';
                node.color.border = node.color.border || '#155724'; 
                node.color.highlight.border = node.color.highlight.border || '#155724';
                node.borderWidth = Math.max(node.borderWidth || 0, 3);
            }
            
            newNodes.push(node);
        });

        // Add edges
        for (const fromState in dfa.transitions) {
            for (const symbol in dfa.transitions[fromState]) {
                const toState = dfa.transitions[fromState][symbol];
                newEdges.push({ from: fromState, to: toState, label: symbol });
            }
        }
        
        dfaNetwork.setOptions(graphOptions); // Use unified hierarchical options
        dfaNetwork.setData({ nodes: newNodes, edges: newEdges });
    }

    /**
     * Draws a DFA transition table.
     */
    function drawDFATable(dfa, tableContainer) {
        tableContainer.innerHTML = '';
        let table = document.createElement('table');
        
        let headerRow = table.insertRow();
        let stateHeader = headerRow.insertCell();
        stateHeader.innerHTML = "<b>State</b>";
        dfa.alphabet.forEach(symbol => {
            let symbolHeader = headerRow.insertCell();
            symbolHeader.innerHTML = `<b>${symbol}</b>`;
        });

        // Get states and sort them alphabetically
        const sortedStates = Array.from(dfa.states).sort((a, b) => {
             // Basic alphabetical sort for the long names
             return a.localeCompare(b);
        });

        sortedStates.forEach(state => {
            let row = table.insertRow();
            let stateCell = row.insertCell();
            let stateName = state;
            if (state === dfa.startState) stateName = "→ " + stateName;
            if (dfa.finalStates.has(state)) stateName = "*" + stateName;
            stateCell.innerHTML = stateName;

            dfa.alphabet.forEach(symbol => {
                let transitionCell = row.insertCell();
                let toState = (dfa.transitions[state] && dfa.transitions[state][symbol]) ? dfa.transitions[state][symbol] : "—";
                if (toState === '∅') toState = "—";
                transitionCell.innerHTML = toState;
            });
        });
        tableContainer.appendChild(table);
    }

    // --- Helper utils ---
    
    function stateSetToString(stateSet) {
        if (stateSet.size === 0) return '∅'; 
        
        return Array.from(stateSet).sort((a, b) => {
            const numA = parseInt((a.match(/\d+/) || [0])[0]);
            const numB = parseInt((b.match(/\d+/) || [0])[0]);
            
            if (numA !== numB) {
                return numA - numB;
            }
            return a.localeCompare(b);
        }).join(',');
    }

    function isFinalState(stateSet, nfaFinalStates) {
        for (const state of stateSet) {
            if (nfaFinalStates.has(state)) return true;
        }
        return false;
    }
});