const state = {
  active_file: {
    path: null,
    pending_build: null
  }
}

const mutations = {
  setActiveFilePath(state, path) {
    state.active_file.path = path;
    state.active_file.pending_build = null;
  },
  clearBuild(state) {
    state.active_file.pending_build = null;
  },
  markBuilt(state) {
    state.active_file.pending_build = state.active_file.path;
  }
}

const getters = {
  activeFilePath: state => state.active_file.path,
  pendingBuild: state => state.active_file.pending_build
}

export default {
  state,
  mutations,
  getters
}

