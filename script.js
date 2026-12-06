// browser-sync start --server --files
const CONFIG = {
    TOTAL_POKEMON_COUNT: 1025,
    // Si no especificas un límite, devolverá 20 por defecto al pasar null.
    POKEMON_RESULTS_LIMIT: 4,
    BASE_URL: 'https://pokeapi.co/api/v2',

    URL_QUERY_LIMIT: function (urlNext = null) {
        if (!urlNext) {
            return `${this.BASE_URL}/pokemon?limit=${this.POKEMON_RESULTS_LIMIT}&offset=0`;
        }

        return urlNext;
    },
}

/**
 * @function fetchBasicPokemonList
 * @description - Obtiene una lista básica que incluye el nombre y 
 * la URL de cada Pokémon. 
 * @param {string} url
 * @returns {Array<Object>}
 */
const fetchBasicPokemonList = async function fetchBasicPokemonList(urlNextPage) {
    const response = await fetch(CONFIG.URL_QUERY_LIMIT(urlNextPage))
    const { ok, status, statusText } = response

    if (!ok) {
        throw new Error(`Error ${status}: ${statusText || 'No se pudo obtener la lista de Pokémon.'}`)
    }

    return response.json();
}

/**
 * @function fetchDetailedPokemonList
 * @description - Obtiene una lista detallada de cada Pokémon, incluyendo 
 * información adicional como tipo, habilidades, etc.
 * @param {string} url - La URL de la API que se utiliza para obtener la lista inicial 
 * de nombres y URLs de Pokémon.
 * @returns {Array<Object>}
 */
const fetchDetailedPokemonList = async function fetchDetailedPokemonList(list = []) {
    return Promise.all(list.map(pokemonBasicInfo => fetchPokemonByID(pokemonBasicInfo.name)));
}

const createPaginationLinks = function (previousUrl, nextUrl) {
    const prevLinkEl = previousUrl 
        ? `<a class="button pagination-nav__prev icon-left-arrow" href="${previousUrl}">Prev</a>` 
        : '';
    const nextLinkEl = nextUrl 
        ? `<a class="button pagination-nav__next icon-right-arrow" href="${nextUrl}">Next</a>` 
        : '';
    
        return `${prevLinkEl} ${nextLinkEl}`;
};

const renderPagination = function renderPagination(paginationContainerId, previousUrl, nextUrl) {
    const paginationContainerEl = document.getElementById(paginationContainerId)

    if (!paginationContainerEl) { 
        return; 
    }
    
    const paginationLinks = createPaginationLinks(previousUrl, nextUrl)
    paginationContainerEl.innerHTML = paginationLinks
}



/**
 * fetchPokemonByID()
 *
 * @param {Number|String} id
 * @returns {Object}
 */
const fetchPokemonByID = async function fetchPokemonByID(id) {
    if (!id) {
        throw new Error('ID proporcionado no es válido')
    }

    const response = await fetch(`${CONFIG.BASE_URL}/pokemon/${id}`)

    if (!response.ok) {
        throw new Error('¡Ups! No se encontró el Pokémon que estabas buscando. 😢')
    }

    return response.json();
}


/**
 *  @function fetchPokemonListByType
 *  @param {string} id
 *  @return {Object}
 */
// TTODO: Validar cuando un tipo no devuelve ningun pokemon, array vacío.
 const fetchPokemonListByType  = async function fetchPokemonListByType(id) {
    if (!id) {
        throw new Error('ID no valido')
    }

    const response = await fetch(`${CONFIG.BASE_URL}/type/${id}`)

    if (!response.ok) {
        throw new Error(`No se encontraron pokemones para el tipo con ID: ${id}`)
    }

    return response.json();
}

/**
 * Obtiene el último segmento de la URL, que típicamente es un ID.
 * 
 * @function getIdUrl
 * @param {string} url
 * @returns {string} 
 */
const getIdUrl = function getIdUrl(url) {
    const id = url?.split('/').slice(-2)[0] ?? ''
    return id;
}

/**
 * @function fetchPokemonTypes
 * @returns {Array<{type: string, id: string}>} 
 */
const fetchPokemonTypes = async function fetchPokemonTypes() {
    try {
        const response = await fetch(`${CONFIG.BASE_URL}/type`)
        const { ok, status } = response

        if (!ok) {
            throw new Error(`Error ${status}: No se pudieron obtener los tipos de Pokémon. Intenta nuevamente más tarde.`)
        }
        
        const { results: types } = await response.json()
        
        return types.map(({ name, url }) => {
            return {
                type: name,
                id: getIdUrl(url),
            };
        })
    } catch (ex) {
        console.log(ex)   
    }
}


/**
 * createTemplateCard()
 * @param {Number} id Recibe un número.
 * @param {String} name
 * @param {String} imageType Por defecto, usa 'svg' otra opción es 'png'.
 * @param {Object} imageSprties Recibe un objeto con todos los sprites.
 * @param {Object} types
 */
 const createTemplateCard = function ({
    id, 
    imageType = 'svg', 
    imageSprites, 
    name, 
    types: [firstType, secondType] = []
}) {
     // Apartir del 650 no hay imagenes svg del pokemon.
     // Por ende, devuelve svg si existe y, si no, la version 'png'.
    const imagePNG = imageSprites?.front_default ?? ''
    const image = imageSprites?.other?.dream_world?.front_default ?? imagePNG
    firstType = firstType?.type?.name ?? ''
    secondType = secondType ? `<span class="tag">${secondType.type.name}</span>` : ''
    id = String(id).padStart(3, '0')

    let template = `
        <div class="card-pokemon__content">
            <span class="icon-pokeball card-pokemon__id"><span>#${id}</span></span>
            <div class="card-pokemon__container-image">
                <img class="card-pokemon__image" src="${image}" alt="">
            </div>
            <h2 class="card-pokemon__name">${name}</h2>
        </div>
        <div class="card-pokemon__tags">
            <span class="tag">${firstType}</span>
            ${secondType}
        </div>
    `
    return template
}


/**
 * randomPokemon()
 *  
 */
const randomPokemon = async function () {
  const id = Math.ceil(Math.random()*CONFIG.TOTAL_POKEMON_COUNT)
  try {
    const pokemon = await fetchPokemonByID(id)
    renderPokemon(pokemon)
  } catch (ex) {
    console.error(ex)
    renderMessage('js-pokemonContainer', ex.message)
  }
}

/**
 * getDataForm()
 *  
 */
 const getDataForm = function () {
    const formEl = document.getElementById('js-formSearch')
    if (!formEl) return;
    
    formEl.addEventListener('submit', async function(e) {
        e.preventDefault()
        const idOrName = document.getElementById('js-inputSearch').value.trim()
        if (!idOrName) return

        try {
            const pokemon = await fetchPokemonByID(idOrName.toLowerCase())
            renderPokemon(pokemon)
        } catch (ex) {
            console.error(ex)
            renderMessage('js-pokemonContainer', ex.message)
        } finally {
            formEl.reset()
        }
    })
}


/**
 * getOptionFromSelect()
 *  
 */
 const getOptionFromSelect = function (selectEl) {
    const currentOptionEl = selectEl.options[selectEl.selectedIndex]
    const id = currentOptionEl.value
    return id
}


/**
 * getSelect()
 *  
 */
const getSelect  = function () {
    const selectEl = document.getElementById('js-select')
    if (!selectEl) return

    selectEl.addEventListener('change', async function (e) {
        e.preventDefault()
        const id = getOptionFromSelect(e.target)
        if (!id) {
            loadPokemonPage()
            return
        }

        try {
            const pokemonListByType = await fetchPokemonListByType(id)
            await renderPokemonListByType(pokemonListByType)
        } catch (ex) {
            console.error(ex)
            renderListMessage(ex.message)
        }
    })

}


/**
 * renderMessage()
 * 
 * @param {String} id
 * @param {String} message
 */
 const renderMessage = function (id, message) {
    renderMessageInElement(document.getElementById(id), message)
}

const renderMessageInElement = function (containerEl, message) {
    if (!containerEl) return
    const spanEl = document.createElement('span')

    containerEl.innerHTML = ''
    spanEl.setAttribute('class', 'showMessageError')
    spanEl.textContent = message
    containerEl.append(spanEl)
}

/**
 * renderListMessage()
 * Muestra el mensaje dentro del grid para no eliminar la paginación ni el grid.
 *
 * @param {String} message
 */
const renderListMessage = function (message) {
    renderMessageInElement(document.querySelector('#js-pokemon-list .grid'), message)
}



/**
 * renderPokemonList()
 *  
 */
const renderPokemonList = async function renderPokemonList(list) {
    const pokemonListFragment = document.createDocumentFragment()
    const pokemonListEl = document.querySelector('#js-pokemon-list .grid')    
    
    if (!list) return
    
    for (const pokemon of list) {
        const { id, sprites, name, types } = pokemon
        const articleEl = document.createElement('article')
        articleEl.setAttribute('class', 'grid__item  card  card-pokemon')

        const cardPokemon = createTemplateCard({
            id,
            imageSprites: sprites,
            name,
            types
        })

        articleEl.innerHTML = cardPokemon
        pokemonListFragment.append(articleEl)
    }

    pokemonListEl.innerHTML = ''
    pokemonListEl.append(pokemonListFragment)
  }


/**
 * renderPokemon()
 *  
 */
const renderPokemon = async function (pokemon) {
    const pokemonContainerEl = document.getElementById('js-pokemonContainer')
    if (!pokemonContainerEl) return
    const divEl = document.createElement("div")
    divEl.setAttribute('class', 'card-pokemon  card-pokemon--vertical')
    pokemonContainerEl.innerHTML = ''
    
    const cardPokemon = createTemplateCard({
        id: pokemon.id,
        imageSprites: pokemon.sprites,
        name: pokemon.name,
        types: pokemon.types
    })

    divEl.innerHTML = cardPokemon
    pokemonContainerEl.append(divEl)
}


/**
 * renderRandomPokemon()
 *  
 */
const renderRandomPokemon = function () {
    const linkEl = document.getElementById('js-linkRandomGenerator')
    if (!linkEl) return

    linkEl.addEventListener('click', function (e) {
        e.preventDefault()
        randomPokemon()
    })
}


/**
 * renderPokemonListByType()
 *  
 */
const renderPokemonListByType = async function ({ pokemon: pokemonList = [] } = {}) {
    const pokemonListByTypeFragment = document.createDocumentFragment()
    const pokemonListEl = document.querySelector('#js-pokemon-list .grid')
    if (!pokemonListEl) return

    if (pokemonList.length === 0) {
        renderListMessage('No se encontraron Pokémon para este tipo.')
        return
    }

    const detailedList = await Promise.all(
        pokemonList.map(({ pokemon }) => fetchPokemonByID(pokemon.name))
    )

    for (const { id, name, sprites, types } of detailedList) {
        const articleEl = document.createElement("article")
        articleEl.setAttribute('class', 'grid__item  card  card-pokemon')
        articleEl.innerHTML = createTemplateCard({id, imageSprites: sprites, name, types})
        pokemonListByTypeFragment.append(articleEl)
    }
    pokemonListEl.innerHTML = ''
    pokemonListEl.append(pokemonListByTypeFragment)
}


/**
 * renderOptionElToSelect()
 *  
 */
const renderOptionElToSelect = async function () {
    let optionListFragment = document.createDocumentFragment()
    let selectEl = document.getElementById('js-select')
    let typeList = await fetchPokemonTypes()

    if (!selectEl) return
    if (!typeList || typeList.length === 0) return
    
    for (let type of typeList) {
        let optionEl = document.createElement('option')
        optionEl.setAttribute('class', 'select__item')
        optionEl.setAttribute('value', type.id)
        optionEl.textContent = type.type
        optionListFragment.append(optionEl)
    }
  
    selectEl.append(optionListFragment)
}

/**
 * renderOptionElToSelect()
 * @param {Event} e
 * @param {String} classOfElement
 */
const getHrefPaginationButtons = function (e, classOfElement) {
    
    if (!e.target.matches(classOfElement)) {
        return;
    }
    
    e.preventDefault()
    const link = e.target.getAttribute('href')
    
    return link
}

renderOptionElToSelect()
renderRandomPokemon()
getDataForm()
getSelect()

/**
 * loadPokemonPage()
 * Obtiene una página de la lista, renderiza la paginación y las tarjetas.
 *
 * @param {String} [url]
 */
const loadPokemonPage = async function loadPokemonPage(url) {
    try {
        const { results: pokemonList, previous, next } = await fetchBasicPokemonList(url)
        renderPagination('js-pagination', previous, next)
        const pokemonListDetailed = await fetchDetailedPokemonList(pokemonList)
        renderPokemonList(pokemonListDetailed)
    } catch (ex) {
        console.error(ex)
        renderListMessage(ex.message || 'Ocurrió un error')
    }
}

document.addEventListener('DOMContentLoaded', () => loadPokemonPage())
document.addEventListener('DOMContentLoaded', randomPokemon)
document.addEventListener('click', async e => {
    const link = getHrefPaginationButtons(e, '.pagination-nav a')
    
    if (!link) {
        return; 
    }

    loadPokemonPage(link)
})